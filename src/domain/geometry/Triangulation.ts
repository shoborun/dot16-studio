import type { Point } from './Geometry';

/** 頂点のインデックス 3 つで表す三角形 */
export interface Triangle {
  a: number;
  b: number;
  c: number;
}

export type Segment = readonly [number, number];

const EPS = 1e-9;

/**
 * 少数の点を Delaunay 三角形分割する（Bowyer–Watson 法）。
 * グラデーションの点は多くても数十個なので、単純な O(n²) 実装で十分。
 */
export class Triangulation {
  static delaunay(points: readonly Point[]): Triangle[] {
    const n = points.length;
    if (n < 3) return [];
    const pts: Array<[number, number]> = points.map(p => [p[0], p[1]]);

    // すべての点を含む大きな三角形から始める
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (const [x, y] of pts) {
      if (x < minX) minX = x;
      if (y < minY) minY = y;
      if (x > maxX) maxX = x;
      if (y > maxY) maxY = y;
    }
    const d = Math.max(maxX - minX, maxY - minY, 1) * 20;
    const mx = (minX + maxX) / 2;
    const my = (minY + maxY) / 2;
    pts.push([mx - d, my - d], [mx, my + d], [mx + d, my - d]);

    let tris: Triangle[] = [{ a: n, b: n + 1, c: n + 2 }];
    for (let i = 0; i < n; i++) {
      const p = pts[i];
      const bad = tris.filter(t => Triangulation.inCircumcircle(pts, t, p));
      const edges: Segment[] = [];
      for (const t of bad) {
        for (const e of Triangulation.triEdges(t)) {
          const shared = bad.some(o => o !== t && Triangulation.hasEdge(o, e));
          if (!shared) edges.push(e);
        }
      }
      tris = tris.filter(t => !bad.includes(t));
      for (const [a, b] of edges) tris.push({ a, b, c: i });
    }

    // 補助の頂点を含む三角形と、つぶれた三角形を除く
    return tris.filter(t =>
      t.a < n && t.b < n && t.c < n &&
      Math.abs(Triangulation.cross(pts[t.a], pts[t.b], pts[t.c])) > EPS
    );
  }

  /** 三角形の辺（重複なし） */
  static edges(tris: readonly Triangle[]): Segment[] {
    const seen = new Set<string>();
    const out: Segment[] = [];
    for (const t of tris) {
      for (const [a, b] of Triangulation.triEdges(t)) {
        const key = a < b ? `${a}-${b}` : `${b}-${a}`;
        if (!seen.has(key)) {
          seen.add(key);
          out.push([a, b]);
        }
      }
    }
    return out;
  }

  /** 外周の辺（1 つの三角形にしか属さない辺） */
  static boundary(tris: readonly Triangle[]): Segment[] {
    const count = new Map<string, Segment>();
    const uses = new Map<string, number>();
    for (const t of tris) {
      for (const [a, b] of Triangulation.triEdges(t)) {
        const key = a < b ? `${a}-${b}` : `${b}-${a}`;
        count.set(key, [a, b]);
        uses.set(key, (uses.get(key) ?? 0) + 1);
      }
    }
    return [...count.entries()].filter(([k]) => uses.get(k) === 1).map(([, e]) => e);
  }

  /** 重心座標。三角形がつぶれていれば null */
  static barycentric(p: Point, a: Point, b: Point, c: Point): [number, number, number] | null {
    const det = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]);
    if (Math.abs(det) < EPS) return null;
    const w0 = ((b[1] - c[1]) * (p[0] - c[0]) + (c[0] - b[0]) * (p[1] - c[1])) / det;
    const w1 = ((c[1] - a[1]) * (p[0] - c[0]) + (a[0] - c[0]) * (p[1] - c[1])) / det;
    return [w0, w1, 1 - w0 - w1];
  }

  /** 線分 a-b 上で p に最も近い位置（t: 0〜1）と、その距離の 2 乗 */
  static closestOnSegment(p: Point, a: Point, b: Point): { t: number; d2: number } {
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const len2 = dx * dx + dy * dy;
    const t = len2 === 0 ? 0 : Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / len2));
    const qx = a[0] + dx * t - p[0];
    const qy = a[1] + dy * t - p[1];
    return { t, d2: qx * qx + qy * qy };
  }

  private static triEdges(t: Triangle): Segment[] {
    return [[t.a, t.b], [t.b, t.c], [t.c, t.a]];
  }

  private static hasEdge(t: Triangle, [a, b]: Segment): boolean {
    const v = [t.a, t.b, t.c];
    return v.includes(a) && v.includes(b);
  }

  private static cross(a: readonly number[], b: readonly number[], c: readonly number[]): number {
    return (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  }

  /** p が三角形 t の外接円の内側にあるか（三角形の向きに依存しない） */
  private static inCircumcircle(pts: ReadonlyArray<readonly number[]>, t: Triangle, p: readonly number[]): boolean {
    const [a, b, c] = [pts[t.a], pts[t.b], pts[t.c]];
    const ax = a[0] - p[0], ay = a[1] - p[1];
    const bx = b[0] - p[0], by = b[1] - p[1];
    const cx = c[0] - p[0], cy = c[1] - p[1];
    const det =
      (ax * ax + ay * ay) * (bx * cy - cx * by) -
      (bx * bx + by * by) * (ax * cy - cx * ay) +
      (cx * cx + cy * cy) * (ax * by - bx * ay);
    const orient = Triangulation.cross(a, b, c);
    return orient > 0 ? det > EPS : det < -EPS;
  }
}
