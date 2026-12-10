import { useState } from 'react';
import { Icon } from '../icons';

const KEY = 'dot16_mobile_notice_closed';

const wasClosed = () => {
  try {
    return localStorage.getItem(KEY) === '1';
  } catch {
    return false;
  }
};

/** スマホでの簡易表示の案内（閉じると次回から出さない。幅の狭い画面でだけ表示） */
export function MobileNotice() {
  const [closed, setClosed] = useState(wasClosed);
  if (closed) return null;
  const close = () => {
    setClosed(true);
    try {
      localStorage.setItem(KEY, '1');
    } catch {
      // 保存できなくても閉じるだけにする
    }
  };
  return (
    <div className="mobile-notice" role="note">
      <span>スマートフォンでは簡易表示です。PC・タブレットでのご利用をおすすめします。</span>
      <button type="button" className="icon-btn" aria-label="閉じる" onClick={close}>
        <Icon name="close" size={12} />
      </button>
    </div>
  );
}
