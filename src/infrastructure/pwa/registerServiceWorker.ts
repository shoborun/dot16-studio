/** 本番ビルド時のみ Service Worker を登録してオフライン動作・インストールを可能にする */
export function registerServiceWorker(enabled: boolean): void {
  if (!enabled || !('serviceWorker' in navigator)) return;
  if (!/^https?:$/.test(location.protocol)) return;
  const register = () => {
    navigator.serviceWorker.register('./sw.js', { scope: './' }).catch(() => {
      // 登録失敗時もアプリ自体は動作させる
    });
  };
  if (document.readyState === 'complete') register();
  else window.addEventListener('load', register);
}
