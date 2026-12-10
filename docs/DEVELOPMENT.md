# 開発・公開メモ

## 開発

```bash
npm install
npm run dev       # 開発サーバー
npm run build     # 型チェック + 本番ビルド（dist/）
npm run preview   # ビルド結果を確認
```

## 公開（GitHub Pages）

`main` に push すると `.github/workflows/deploy.yml` が自動でビルドして
https://shoborun.github.io/dot16-studio/ に公開します（Settings → Pages → Source は GitHub Actions）。
Service Worker のキャッシュ名はビルドごとに自動で変わるため、更新は次回起動時に反映されます。

## リポジトリの Variables（Settings → Secrets and variables → Actions → Variables）

| Name | 内容 | 未設定のとき |
| --- | --- | --- |
| `GOOGLE_SITE_VERIFICATION` | Search Console の確認タグ（タグ全体、または content の値） | 確認タグを出力しない |
| `GOATCOUNTER_CODE` | GoatCounter のコード（例: `dot16`）。`https://dot16.goatcounter.com/` のような URL でも可 | 閲覧数の統計を出力しない |

変更したら Actions タブで最新の実行を「Re-run all jobs」するか、何か push すると反映されます。

### GoatCounter（閲覧数の統計）の始め方

1. https://www.goatcounter.com/signup でアカウントを作成（Code に好きな名前、例: `dot16`）
2. 上の表のとおり `GOATCOUNTER_CODE` に、そのコードを登録して再デプロイ
3. 統計は `https://（コード）.goatcounter.com/` で見られます

## 検索エンジン向けの設定

`index.html` に、タイトル・説明文・canonical・OGP 画像（`public/og-image.png`）・構造化データ（WebApplication）を設定済み。
`public/robots.txt` と `public/sitemap.xml` も配置しています。

## 構成（レイヤードアーキテクチャ）

依存の向きは `presentation → application → domain`、`infrastructure → application(ports) / domain` です。

```
src/
├─ domain/            # 純粋なモデルとアルゴリズム（ブラウザ API に依存しない）
│  ├─ color/          # Color: HEX/RGB/HSL/HSV 変換
│  ├─ geometry/       # 座標・矩形、Triangulation（Delaunay 三角形分割）
│  ├─ pixel/          # PixelBuffer, Compositor(合成), PixelTransform(移動/反転/回転)
│  ├─ drawing/        # ShapeGeometry(均等直線/ブラシ/ミラー), FloodFill
│  ├─ adjust/         # ColorAdjust, GradientRecolor, AutoAntiAlias, ColorReduction
│  ├─ palette/        # Palette, ColorRamp
│  └─ document/       # Layer, PixelDocument(レイヤー集合の集約)
├─ application/       # ユースケースと状態（EditorStore, History, services/, ports.ts）
├─ infrastructure/    # ports の実装（保存形式、ファイル入出力、クリップボード、PWA）
├─ presentation/      # React コンポーネント（useSyncExternalStore でストアを購読）
├─ container.ts       # コンポジションルート（依存の注入）
└─ main.tsx
```

## プロジェクトファイル (.d16)

`D16Z` + deflate 圧縮した `[メタ長][メタ JSON][レイヤーごとの RGBA 1024 byte]`。
メタにプロジェクト名・レイヤー名・表示状態・不透明度・アクティブレイヤー・パレット・使用色履歴を保持します。
