import { useCallback, useEffect, useLayoutEffect, useRef, useState, type DragEvent, type PointerEvent as RPointerEvent } from 'react';
import { GradientRecolor } from '../../domain/adjust/GradientRecolor';
import { GRID } from '../../domain/constants';
import type { Point } from '../../domain/geometry/Geometry';
import { Selection } from '../../domain/geometry/Selection';
import { DND, hasType } from '../dnd';
import { useEditor } from '../EditorContext';
import { Icon } from '../icons';
import { CanvasRenderer, type CanvasLayout } from '../rendering/CanvasRenderer';
import { MobileNotice } from './MobileNotice';
import { SelectionMenu } from './SelectionMenu';

const cssVar = (name: string, fallback: string) =>
  getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback;

/** 絵の周りに残す余白（px） */
const FIT_MARGIN = 40;

export function CanvasStage() {
  const app = useEditor();
  const { store, interaction, view, actions } = app;
  const viewportRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rendererRef = useRef(new CanvasRenderer());
  const panRef = useRef<{ x: number; y: number } | null>(null);
  const [vp, setVp] = useState({ w: 600, h: 600 });
  const [panning, setPanning] = useState(false);
  const [fileOver, setFileOver] = useState(false);
  const [menu, setMenu] = useState<{ x: number; y: number } | null>(null);
  const closeMenu = useCallback(() => setMenu(null), []);
  const empty = store.document.isEmpty;

  useLayoutEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      const r = el.getBoundingClientRect();
      setVp({ w: Math.max(1, Math.floor(r.width)), h: Math.max(1, Math.floor(r.height)) });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  /** 現在の倍率・移動量から、デバイスピクセルでの配置を求める */
  const layout = (): CanvasLayout => {
    const dpr = window.devicePixelRatio || 1;
    const fitCell = Math.max(2, Math.floor((Math.min(vp.w, vp.h) - FIT_MARGIN * 2) / GRID));
    const cell = Math.max(1, Math.round(fitCell * store.viewport.zoom * dpr));
    const size = cell * GRID;
    return {
      dpr,
      cell,
      ox: Math.round((vp.w * dpr - size) / 2 + store.viewport.panX * dpr),
      oy: Math.round((vp.h * dpr - size) / 2 + store.viewport.panY * dpr)
    };
  };

  const brushRect = () => {
    const c = store.cursor;
    if (!c || store.tool !== 'pen' || store.altDown || store.adjustPanel === 'gradient' || panning) return null;
    const n = store.penSize;
    const off = Math.floor((n - 1) / 2);
    const x = Math.max(0, c[0] - off);
    const y = Math.max(0, c[1] - off);
    return { x, y, w: Math.min(GRID, c[0] - off + n) - x, h: Math.min(GRID, c[1] - off + n) - y };
  };

  const draw = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const l = layout();
    const w = Math.round(vp.w * l.dpr);
    const h = Math.round(vp.h * l.dpr);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    const f = store.floating;
    rendererRef.current.render(canvas, {
      composite: store.document.flatten(f ? { buffer: f.buffer, x: f.x, y: f.y } : null),
      preview: store.shapePreview,
      previewColor: store.color,
      symmetry: store.symmetry,
      mask: store.selectionMask,
      selection: store.selection ? store.selection.outline() : null,
      floating: f ? Selection.outlineOf((x, y) => f.shape.alpha(x, y) > 0, f.x, f.y, f.buffer.width, f.buffer.height) : null,
      showGrid: store.view.showGrid,
      showGuide: store.view.showGuide,
      accent: cssVar('--accent', '#555555'),
      gradient: store.adjustPanel === 'gradient'
        ? { ...app.adjust.gradient, links: GradientRecolor.areaLinks(app.adjust.gradient.stops) }
        : null,
      brush: brushRect()
    }, l);
  };

  useEffect(draw);

  // 選択範囲の点線（業務用途のため控えめな速度）
  const animating = !empty && !!(store.selection || store.floating);
  useEffect(() => {
    if (!animating) return;
    const id = window.setInterval(() => {
      rendererRef.current.march = (rendererRef.current.march + 1) % 8;
      draw();
    }, 200);
    return () => window.clearInterval(id);
  });

  // ホイールで拡大縮小（マウス位置を中心に）。passive:false で既定のスクロールを止める
  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      if (store.document.isEmpty) return;
      const r = el.getBoundingClientRect();
      const anchor = { x: e.clientX - r.left - r.width / 2, y: e.clientY - r.top - r.height / 2 };
      const factor = Math.exp(-Math.max(-100, Math.min(100, e.deltaY)) * 0.0025);
      view.zoomTo(store.viewport.zoom * factor, anchor);
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [store, view]);

  /** 画面座標 → ピクセル座標。clamp=false なら絵の外は null */
  const cellOf = (clientX: number, clientY: number, clamp: boolean): Point | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const r = canvas.getBoundingClientRect();
    const l = layout();
    const x = Math.floor(((clientX - r.left) * l.dpr - l.ox) / l.cell);
    const y = Math.floor(((clientY - r.top) * l.dpr - l.oy) / l.cell);
    const inside = x >= 0 && x < GRID && y >= 0 && y < GRID;
    if (!inside && !clamp) return null;
    return [Math.max(0, Math.min(GRID - 1, x)), Math.max(0, Math.min(GRID - 1, y))];
  };

  // ---------- タッチ操作（2 本指で拡大・移動、長押しで選択範囲メニュー） ----------
  const touches = useRef(new Map<number, { x: number; y: number }>());
  const gesture = useRef<{ dist: number; mx: number; my: number } | null>(null);
  const longPress = useRef<{ timer: number; x: number; y: number } | null>(null);

  const cancelLongPress = () => {
    if (longPress.current) window.clearTimeout(longPress.current.timer);
    longPress.current = null;
  };

  const gestureState = () => {
    const [a, b] = [...touches.current.values()];
    return { dist: Math.hypot(a.x - b.x, a.y - b.y), mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2 };
  };

  const onPointerDown = (e: RPointerEvent<HTMLCanvasElement>) => {
    // ホイールクリック長押しでつかんで移動
    if (e.button === 1) {
      e.preventDefault();
      e.currentTarget.setPointerCapture(e.pointerId);
      panRef.current = { x: e.clientX, y: e.clientY };
      setPanning(true);
      return;
    }
    if (e.pointerType === 'touch') {
      touches.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (touches.current.size === 2) {
        // 2 本目の指: 描きかけをやめて拡大・移動に切り替える
        cancelLongPress();
        if (interaction.busy) interaction.abort();
        gesture.current = gestureState();
        e.currentTarget.setPointerCapture(e.pointerId);
        return;
      }
      if (touches.current.size > 2 || gesture.current) return;
    }
    if (e.button !== 0) return;
    const inside = cellOf(e.clientX, e.clientY, false);
    // マウスツールは絵の外から押し始めても範囲選択できる
    if (!inside && store.tool !== 'move') return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    // タッチ・ペンで選択範囲を長押しするとメニュー
    if (e.pointerType !== 'mouse' && interaction.hasSelectionAt(inside)) {
      const x = e.clientX;
      const y = e.clientY;
      longPress.current = {
        x, y,
        timer: window.setTimeout(() => {
          longPress.current = null;
          interaction.release();
          setMenu({ x, y });
        }, 550)
      };
    }
    interaction.pointerDown(inside ?? cellOf(e.clientX, e.clientY, true)!, !inside, {
      add: e.shiftKey,
      subtract: e.ctrlKey || e.metaKey
    });
  };

  const onPointerMove = (e: RPointerEvent<HTMLCanvasElement>) => {
    const pan = panRef.current;
    if (pan) {
      view.panBy(e.clientX - pan.x, e.clientY - pan.y);
      panRef.current = { x: e.clientX, y: e.clientY };
      return;
    }
    if (e.pointerType === 'touch' && touches.current.has(e.pointerId)) {
      touches.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
      const g = gesture.current;
      if (g && touches.current.size >= 2) {
        const now = gestureState();
        const r = viewportRef.current!.getBoundingClientRect();
        const anchor = { x: now.mx - r.left - r.width / 2, y: now.my - r.top - r.height / 2 };
        if (g.dist > 0) view.zoomTo(store.viewport.zoom * (now.dist / g.dist), anchor);
        view.panBy(now.mx - g.mx, now.my - g.my);
        gesture.current = now;
        return;
      }
      if (gesture.current) return;
    }
    const lp = longPress.current;
    if (lp && Math.hypot(e.clientX - lp.x, e.clientY - lp.y) > 8) cancelLongPress();
    if (interaction.busy) {
      interaction.pointerMove(cellOf(e.clientX, e.clientY, true)!);
    } else if (e.pointerType === 'mouse') {
      interaction.hover(cellOf(e.clientX, e.clientY, false));
    }
  };

  const onPointerUp = (e: RPointerEvent<HTMLCanvasElement>) => {
    if (panRef.current && (e.button === 1 || e.type === 'pointercancel')) {
      panRef.current = null;
      setPanning(false);
      return;
    }
    cancelLongPress();
    if (e.pointerType === 'touch') {
      touches.current.delete(e.pointerId);
      if (gesture.current) {
        // すべての指が離れるまで描画には戻らない
        if (touches.current.size === 0) gesture.current = null;
        else if (touches.current.size === 1) gesture.current = null;
        return;
      }
    }
    interaction.pointerUp();
    if (e.pointerType !== 'mouse') interaction.hover(null);
  };

  const onDragOver = (e: DragEvent) => {
    if (hasType(e, DND.color)) {
      if (empty) return;
      e.preventDefault();
      e.dataTransfer.dropEffect = 'copy';
      interaction.hover(cellOf(e.clientX, e.clientY, false));
    } else if (hasType(e, 'Files')) {
      e.preventDefault();
      if (!fileOver) setFileOver(true);
    }
  };

  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setFileOver(false);
    const color = e.dataTransfer.getData(DND.color);
    if (color) {
      const p = cellOf(e.clientX, e.clientY, false);
      if (p) interaction.dropColor(p, color);
      return;
    }
    const file = e.dataTransfer.files[0];
    if (file) void app.openDroppedFile(file);
  };

  const cursor = store.cursor;
  const zoomPct = Math.round(store.viewport.zoom * 100);
  const canvasClass = ['main-canvas'];
  if (panning) canvasClass.push('panning');
  else if (store.altDown || store.tool === 'eyedropper') canvasClass.push('eyedropper');
  else if (store.tool === 'move' && store.adjustPanel !== 'gradient') {
    canvasClass.push(interaction.isGrabbable(store.cursor) ? 'grab' : 'pointer');
  }

  return (
    <main
      className="center-stage"
      onDragOver={onDragOver}
      onDragLeave={e => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setFileOver(false); }}
      onDrop={onDrop}
    >
      <div className="viewport" ref={viewportRef}>
        {empty ? (
          <div className="empty-state">
            <div className="empty-title">レイヤーがありません</div>
            <div className="empty-actions">
              <button type="button" className="small-btn primary" onClick={() => app.document.addLayer()}>
                <Icon name="plus" />レイヤーを追加
              </button>
              <button type="button" className="small-btn" onClick={() => actions.run('openImage')}>
                <Icon name="image" />画像から開く
              </button>
            </div>
          </div>
        ) : (
          <canvas
            ref={canvasRef}
            className={canvasClass.join(' ')}
            style={{ width: vp.w, height: vp.h }}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
            onPointerLeave={() => { if (!interaction.busy && !panRef.current) interaction.hover(null); }}
            onMouseDown={e => { if (e.button === 1) e.preventDefault(); }}
            onContextMenu={e => {
              e.preventDefault();
              if (interaction.hasSelectionAt(cellOf(e.clientX, e.clientY, false))) setMenu({ x: e.clientX, y: e.clientY });
              else interaction.contextMenu();
            }}
            onDoubleClick={e => {
              const p = cellOf(e.clientX, e.clientY, false);
              if (p) interaction.doubleClick(p, e.shiftKey);
            }}
          />
        )}
        <MobileNotice />
        {menu && <SelectionMenu x={menu.x} y={menu.y} onClose={closeMenu} />}
        {fileOver && <div className="drop-overlay">ドロップして開く（画像 / .d16）</div>}
      </div>
      <footer className="statusbar">
        <span className="mono">
          {cursor ? `${String(cursor[0]).padStart(2, '0')}, ${String(cursor[1]).padStart(2, '0')}` : '--, --'}
        </span>
        <span className="status-sep" />
        <span>{store.toolLabel}{store.tool === 'pen' && store.penSize > 1 ? ` ${store.penSize}px` : ''}</span>
        <span className="status-sep" />
        <span className="mono">{zoomPct}%</span>
        {store.statusExtra && <><span className="status-sep" /><span className="mono status-extra">{store.statusExtra}</span></>}
      </footer>
    </main>
  );
}
