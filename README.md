<p align="center">
  <img src="public/og-image.png" alt="Dot16 Studio - x16 PixelArt Editor" width="720" />
</p>

<p align="center">
  <b>ブラウザで使える無料の x16 ピクセルアート エディタ</b><br />
  A free x16 pixel art editor that runs in your browser.
</p>

<p align="center">
  <a href="https://shoborun.github.io/dot16-studio/"><b>▶ Dot16 Studio を開く / Open Dot16 Studio</b></a>
</p>

<p align="center">
  <a href="#日本語">日本語</a> ・ <a href="#english">English</a>
</p>

---

## 日本語

Dot16 Studio は、16×16 のドット絵（ピクセルアート）を描くためのウェブアプリです。
アイテムアイコンやブロックのテクスチャのような小さな絵を、すばやく・きれいに仕上げることに特化しています。

- **無料・登録不要・インストール不要** — ページを開けばすぐに使えます
- **アプリとしてインストール可能** — 一度開けばオフラインでも動きます（PWA）
- **データは手元に** — 描いた絵はブラウザの中にだけ保存され、サーバーには送られません

### できること

| | |
| --- | --- |
| 描画 | ペン（1〜8px の正方形）・消しゴム・バケツ・スポイト・均等直線（段差がそろった斜め線）・左右/上下ミラー |
| 選択 | マウスツールでドラッグして範囲選択 → そのままドラッグで移動。Shift＋ドラッグで範囲を追加、Ctrl＋ドラッグで取り除き。ダブルクリックでつながった同じ色を選択（Shift で追加）。複数の範囲はまとめて移動・反転・90° 回転・コピー・切り取り |
| レイヤー | 最大 4 枚。名前の変更、ドラッグで並べ替え、不透明度、下と結合 |
| 色 | HSV ピッカー、パレット（プリセット・画像から抽出・使った色を自動追加）、使用色の履歴 |
| カラーランプ | 1 色から、影は青寄り・ハイライトは黄寄りに色相をずらした段階色を作成 |
| 色調補正 | 色相・彩度・明度 / グラデーション色彩変更 / オートアンチエイリアシング / グレースケール / 階調反転 |
| 確認 | 等倍・3×3 タイル・明度（白黒）プレビュー、ピクセルグリッド、中央 8×8 ガイド |
| 保存 | プロジェクト（.d16）と透過 PNG を同時に保存、Ctrl+S で上書き。PNG は x16 / x64 / x128、クリップボードへのコピーも可 |
| 読み込み | 画像を x16 に変換して取り込み（リサイズ方式・減色・二値化） |

### グラデーション色彩変更

描いた絵の **明暗（影やハイライト）はそのままに、色味だけ** をグラデーションに置き換えます。
宝石やクリスタルを「青 → 緑 → 黄」のように色付けしたいときに便利です。

- **エリア**: キャンバスをクリックして色の点を置くと、点どうしを結んだ面の中で色がなめらかにつながります
- **直線方向**: ドラッグした方向に、色を番号順に並べます
- **明るさ**: 暗い部分から明るい部分へ、色を番号順に割り当てます

色の順番はドラッグで入れ替えられます（点の位置は番号に固定され、色だけが入れ替わります）。

### 主なショートカット

| 操作 | キー |
| --- | --- |
| マウス / ペン / 消しゴム / バケツ / スポイト / 直線 | V / B / E / G / I / L |
| ペンを太く / 細く | ] / [ |
| 元に戻す / やり直し | Ctrl+Z / Ctrl+Y |
| 上書き保存 / 名前を付けて保存 | Ctrl+S / Ctrl+Shift+S |
| すべて選択 / 選択範囲を消去 / 選択解除 | Ctrl+A / Delete / Ctrl+D |
| コピー / 切り取り / 貼り付け | Ctrl+C / Ctrl+X / Ctrl+V |
| 画像をクリップボードにコピー | Ctrl+Shift+C |
| ウィンドウに合わせる | Ctrl+0 |
| スポイト（一時的に） | Alt を押しながらクリック |

ショートカットは「表示 → ショートカット設定」で自由に変更できます。
拡大・縮小はマウスホイール、移動はホイールクリックのままドラッグ（タッチ操作では 2 本指）です。

### 対応環境

- **PC**: Windows / Mac / Chromebook / Linux（Google Chrome・Microsoft Edge 推奨）
- **タブレット**: iPad / Android タブレット（2 本指で拡大・移動、長押しで選択範囲メニュー）
- **スマートフォン**: 簡易表示で利用できます（PC・タブレットでの利用をおすすめします）

上書き保存は Chrome・Edge で利用できます。それ以外のブラウザでは、保存はダウンロードになります。

### アプリとしてインストールする

Chrome / Edge でページを開き、アドレスバー右側の「インストール」アイコンを押します。
iPad では Safari の共有メニューから「ホーム画面に追加」を選びます。

### プライバシー

- 描いた絵・パレット・設定は、お使いのブラウザの中（localStorage / IndexedDB）にだけ保存されます
- 閲覧数の集計に [GoatCounter](https://www.goatcounter.com/) を使っています。Cookie は使わず、個人を特定する情報は収集しません

### ライセンス

Copyright (c) 2026 shoborun. All rights reserved.

---

## English

Dot16 Studio is a web app for drawing 16×16 pixel art.
It is built for small pieces such as item icons and block textures, so you can finish them quickly and cleanly.

- **Free, no sign-up, nothing to install** — just open the page
- **Installable as an app** — works offline once opened (PWA)
- **Your data stays with you** — artwork is stored only in your browser and is never sent to a server

### Features

| | |
| --- | --- |
| Drawing | Pen (1–8 px square), eraser, bucket, eyedropper, even-step line, horizontal/vertical mirroring |
| Selection | Drag with the mouse tool to select, then drag to move. Shift+drag adds, Ctrl+drag subtracts. Double-click selects connected same-color pixels (Shift to add). Multiple regions move, flip, rotate 90°, copy and cut together |
| Layers | Up to 4. Rename, drag to reorder, opacity, merge down |
| Color | HSV picker, palettes (presets, extract from image, auto-add used colors), recent colors |
| Color ramp | Build shades from one color — shadows shift toward blue, highlights toward yellow |
| Adjustments | Hue/Saturation/Lightness, gradient recolor, auto anti-aliasing, grayscale, invert |
| Preview | 1:1, 3×3 tiling, value (grayscale) preview, pixel grid, center 8×8 guide |
| Saving | Save the project (.d16) and a transparent PNG together; Ctrl+S overwrites. PNG at x16 / x64 / x128, or copy to clipboard |
| Import | Convert any image to x16 (fit modes, color reduction, alpha threshold) |

### Gradient recolor

Replaces only the **hue and saturation** of your artwork while **keeping its shading**,
which is handy for coloring gems or crystals like "blue → green → yellow".

- **Area**: click to place color points; colors blend across the triangles that connect the points
- **Linear**: drag a direction; colors are laid out in number order
- **Luminance**: colors are mapped from dark to light in number order

Drag a color to change the order (point positions stay with their numbers; only the colors move).

### Supported environments

- **PC**: Windows / Mac / Chromebook / Linux (Google Chrome or Microsoft Edge recommended)
- **Tablet**: iPad / Android tablets (two-finger zoom and pan, long-press for the selection menu)
- **Smartphone**: simplified layout (PC or tablet recommended)

Saving over an existing file requires Chrome or Edge; other browsers download the file instead.

### Privacy

- Artwork, palettes and settings are stored only in your browser (localStorage / IndexedDB)
- Page views are counted with [GoatCounter](https://www.goatcounter.com/), which uses no cookies and collects no personal data

### License

Copyright (c) 2026 shoborun. All rights reserved.
