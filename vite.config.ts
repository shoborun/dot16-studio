import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

/**
 * Google Search Console の所有権確認タグを埋め込む。
 * 環境変数 GOOGLE_SITE_VERIFICATION に確認コード（content の値、またはタグ全体）を入れる。
 * 未設定ならタグは出力しない。
 */
function siteVerification(): Plugin {
  const raw = (process.env.GOOGLE_SITE_VERIFICATION ?? '').trim();
  const token = (/content="([^"]+)"/.exec(raw)?.[1] ?? raw).replace(/[^A-Za-z0-9_\-]/g, '');
  return {
    name: 'dot16-site-verification',
    transformIndexHtml(html) {
      const tag = token ? `<meta name="google-site-verification" content="${token}" />` : '';
      return html.replace('<!-- google-site-verification -->', tag);
    }
  };
}

/** ビルドごとに Service Worker のキャッシュ名を変え、公開後に古いキャッシュが残らないようにする */
function serviceWorkerVersion(): Plugin {
  let outDir = 'dist';
  return {
    name: 'dot16-sw-version',
    apply: 'build',
    configResolved(config) {
      outDir = resolve(config.root, config.build.outDir);
    },
    closeBundle() {
      const file = resolve(outDir, 'sw.js');
      if (!existsSync(file)) return;
      const version = `dot16-${new Date().toISOString().replace(/\D/g, '').slice(0, 14)}`;
      writeFileSync(file, readFileSync(file, 'utf8').replace(/const CACHE_VERSION = '[^']*';/, `const CACHE_VERSION = '${version}';`));
    }
  };
}

// base: './' にしておくと、https://shoborun.github.io/dot16-studio/ のようなサブパスでも動作します
export default defineConfig({
  base: './',
  plugins: [react(), siteVerification(), serviceWorkerVersion()],
  build: {
    outDir: 'dist',
    sourcemap: false
  }
});
