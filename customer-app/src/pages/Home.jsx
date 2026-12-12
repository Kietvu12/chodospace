import { useEffect, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { api } from '../api';
import { useAuth } from '../auth';

export default function Home({ onError }) {
  const { user } = useAuth();
  const [loyalty, setLoyalty] = useState(null);

  useEffect(() => {
    api('/me/loyalty')
      .then(setLoyalty)
      .catch((err) => onError?.(err));
  }, [onError]);

  const cycle = loyalty?.cycle_length || 10;
  const stamps = loyalty?.current_stamps || 0;

  return (
    <div>
      <div className="card">
        <p className="muted">Xin chào</p>
        <h2>{user?.full_name}</h2>
        <p className="muted" style={{ marginTop: 6 }}>{user?.email}</p>
      </div>

      <div className="card">
        <h2>QR tích điểm</h2>
        <p className="muted">Đưa mã này cho nhân viên khi thanh toán.</p>
        <div className="qr-box" style={{ marginTop: 14 }}>
          {loyalty?.qr_token ? (
            <QRCodeSVG value={loyalty.qr_token} size={220} includeMargin />
          ) : (
            <p className="muted">Đang tải QR…</p>
          )}
        </div>
        <p className="muted" style={{ marginTop: 10, wordBreak: 'break-all', fontSize: 12 }}>
          {loyalty?.qr_token || ''}
        </p>
      </div>

      <div className="card">
        <h2>Tiến độ stamp</h2>
        <p className="progress">{stamps}/{cycle} trong chu kỳ hiện tại</p>
        <div className="stamp-row">
          {Array.from({ length: cycle }, (_, i) => (
            <div key={i} className={`stamp-dot${i < stamps ? ' on' : ''}`}>{i + 1}</div>
          ))}
        </div>
        {loyalty?.reward_catalog?.length ? (
          <div style={{ marginTop: 14 }}>
            {loyalty.reward_catalog.map((r) => (
              <p key={r.id} className="muted" style={{ fontSize: 13 }}>
                Mốc {r.unlock_at_stamps}: {r.name}
              </p>
            ))}
          </div>
        ) : null}
      </div>
    </div>
  );
}
