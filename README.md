# Dot16 Studio

ブラウザで使える x16 ピクセルアート エディタ（React + TypeScript / PWA）。

公開 URL: https://shoborun.github.io/dot16-studio/

## 開発

```bash
npm install
npm run dev       # 開発サーバー
npm run build     # 型チェック + 本番ビルド（dist/）
npm run preview   # ビルド結果を確認
```

## GitHub Pages で公開する

1. GitHub に `shoborun/dot16-studio` リポジトリを作り、このフォルダを `main` ブランチに push する
   （`package-lock.json` も一緒にコミットしてください。自動ビルドで使います）
2. リポジトリの **Settings → Pages → Build and deployment → Source** を **GitHub Actions** にする
3. `main` に push するたびに `.github/workflows/deploy.yml` が自動でビルドして公開します
   （進行状況は **Actions** タブで確認できます）

公開後は Chrome のアドレスバー右側の「インストール」アイコンからアプリとしてインストールでき、オフラインでも起動します。
Service Worker のキャッシュ名はビルドごとに自動で変わるため、更新は次回起動時に反映されます。

## Google Search Console に登録する

1. [Search Console](https://search.google.com/search-console) で **URL プレフィックス** に
   `https://shoborun.github.io/dot16-studio/` を入力
2. 確認方法で **HTML タグ** を選び、表示された `<meta name="google-site-verification" content="……">` をコピー
3. GitHub のリポジトリで **Settings → Secrets and variables → Actions → Variables → New repository variable**
   - Name: `GOOGLE_SITE_VERIFICATION`
   - Value: コピーしたタグ全体、または `content` の値だけ
4. **Actions** タブで最新のワークフローを再実行（または何か push）し、公開が終わったら Search Console で **確認**
5. 確認後、Search Console の **サイトマップ** に `sitemap.xml` を送信

検索・SNS 向けに、タイトル・説明文・canonical・OGP 画像（`public/og-image.png`）・構造化データ（WebApplication）・
`robots.txt`・`sitemap.xml` を設定済みです。

## 構成（レイヤードアーキテクチャ）

依存の向きは `presentation → application → domain`、`infrastructure → application(ports) / domain` です。

```
src/
├─ domain/            # 純粋なモデルとアルゴリズム（ブラウザ API に依存しない）
│  ├─ color/          # Color: HEX/RGB/HSL 変換
│  ├─ pixel/          # PixelBuffer, Compositor(合成), PixelTransform(移動/反転/回転)
│  ├─ drawing/        # ShapeGeometry(均等直線/矩形/ミラー), FloodFill
│  ├─ adjust/         # ColorAdjust(HSL/グレー/反転), AutoAntiAlias, ColorReduction(減色)
│  ├─ palette/        # Palette(不変オブジェクト) とプリセット
│  └─ document/       # Layer, PixelDocument(レイヤー集合の集約)
├─ application/       # ユースケースと状態
│  ├─ EditorStore     # 状態 + 変更通知（自作の Observable）
│  ├─ History         # 64 段の Undo/Redo
│  ├─ ports.ts        # 外部への契約（保存・ファイル・画像処理）
│  ├─ services/       # Document / CanvasInteraction / Clipboard / Adjustment /
│  │                  # Palette / Project / Import / Shortcut / View / ActionDispatcher
│  └─ EditorApp       # サービスをまとめたファサード
├─ infrastructure/    # ports の実装
│  ├─ persistence/    # .d16 バイナリ形式, localStorage 自動保存
│  ├─ io/             # ファイル保存/選択, Canvas による画像変換・PNG 化
│  └─ pwa/            # Service Worker 登録
├─ presentation/      # React コンポーネント（useSyncExternalStore でストアを購読）
├─ container.ts       # コンポジションルート（依存の注入）
└─ main.tsx
```

## プロジェクトファイル (.d16)

`D16Z` + deflate 圧縮した `[メタ長][メタ JSON][レイヤーごとの RGBA 1024 byte]`。
メタにレイヤー名・表示状態・不透明度・アクティブレイヤー・パレット・使用色履歴を保持します。

## 主な操作

| 操作 | 方法 |
| --- | --- |
| レイヤー名の変更 | レイヤーをダブルクリック（Enter で確定 / Esc で取消） |
| レイヤーの並べ替え | レイヤーをドラッグ＆ドロップ |
| パレットの並べ替え | 色をドラッグ＆ドロップ |
| ドロップで塗りつぶし | パレット（または使用色の履歴）の色をキャンバスへドロップ |
| スポイト | Alt を押しながらクリック |
| 選択解除 | キャンバスを右クリック |
| アクセントの濃さ | 表示 → アクセントの濃さ |
| プロジェクト名 | メニューバー中央の名前をクリックして入力（保存・PNG のファイル名になります） |
| 保存（Ctrl+S） | 初回は「プロジェクト(.d16)」「画像(.png)」をチェックで選んで保存。以後の Ctrl+S は選んだファイルにまとめて上書き（画像は常に x16）。リロード後も保存先を覚えています |
| 名前を付けて保存（Ctrl+Shift+S） | 同じダイアログで保存先を選び直す。プロジェクト名の変更と、画像サイズ x16 / x64 / x128 の選択もここでできます |
| 未保存の印 | 変更があるとプロジェクト名の横とタブ名に ● |
| エクスポート | ファイル → エクスポート → PNG（ダウンロード）/ クリップボードにコピー（Ctrl+Shift+C、x16） |
| 選択範囲の右クリック | コピー・切り取り・貼り付け・削除 / 左右反転・上下反転・90°回転 / 色調補正 / PNG としてコピー / 選択解除 |
| マウスツール（V） | ドラッグで範囲選択 → 選択範囲をドラッグで移動。クリックで選択解除、ダブルクリックでつながった同じ色を選択 |
| 選択範囲の操作 | 矢印キーで 1px 移動 / Enter で確定 / Esc で取消 / Delete で消去 / Ctrl+A ですべて選択 |
| 拡大・縮小 | キャンバス上でホイール（マウス位置が中心）、またはメニューバー右の拡大率バー。Ctrl+0 でウィンドウに合わせる |
| キャンバスの移動 | ホイールクリックを押したままドラッグ |
| 色の選択 | カラー欄のピッカー（四角で彩度・明度、下のバーで色相） |
| レイヤーをすべて削除 | 最後の 1 枚も削除でき、キャンバスは非表示になります（最大 4 枚） |
| ペンの太さ（1〜8px・正方形） | ツール欄のスライダー、または [ / ] キー |
| パレットへの自動追加 | ペン・バケツ・直線・矩形でパレットに無い色を使うと自動で追加（カスタムに切替） |
| カラーランプ | カラー欄。現在の色を中間色に、影（青寄り）とハイライト（黄寄り）を生成 |
| 明度プレビュー | プレビュー欄の「明度」で白黒表示 |
| ミラー描画・レイヤー変形 | ツール メニュー（Shift+H / Shift+V、Shift+矢印キーでも可） |
| グラデーション色彩変更 | 画像 → グラデーション色彩変更（下記） |

## グラデーション色彩変更

アクティブレイヤーの描いてあるピクセル（選択範囲があればその中だけ）の **明暗はそのままに、色相と彩度だけ** をグラデーションに置き換えます。
宝石やクリスタルを、影やハイライトを残したまま 青→緑→黄 のように色付けする用途を想定しています。

- **点で補間**: キャンバスをクリックして色の点を置き、ドラッグで動かします。点と点の間がなめらかにつながります。
- **直線方向**: キャンバス上をドラッグした方向に、色を並び順どおりに配置します。
- **明るさ**: 暗い部分から明るい部分へ順に色を割り当てます（グラデーションマップ）。

色の点にはパレットの色をドロップして色を変えられます。直線方向と明るさのモードでは、点をドラッグして並び順を変えられます。真っ白・真っ黒のピクセルは明暗を保つため、色が乗りません。
