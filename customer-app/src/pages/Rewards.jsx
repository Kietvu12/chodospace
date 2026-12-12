import { useEffect, useState } from 'react';
import { api } from '../api';

function fmt(v) {
  if (!v) return '—';
  return new Date(v).toLocaleString('vi-VN', { hour12: false });
}

export default function Rewards({ onError }) {
  const [rewards, setRewards] = useState([]);

  useEffect(() => {
    api('/me/rewards')
      .then((data) => setRewards(data.rewards || []))
      .catch((err) => onError?.(err));
  }, [onError]);

  const available = rewards.filter((r) => r.status === 'available');
  const others = rewards.filter((r) => r.status !== 'available');

  return (
    <div>
      <div className="card">
        <h2>Ưu đãi đang có</h2>
        <p className="muted">Đưa cho nhân viên khi muốn đổi.</p>
      </div>
      {available.length ? (
        available.map((r) => (
          <div className="reward" key={r.id}>
            <div>
              <b>{r.name}</b>
              <div className="muted" style={{ fontSize: 13 }}>{r.description}</div>
              <div className="muted" style={{ fontSize: 12, marginTop: 6 }}>Hết hạn: {fmt(r.expires_at)}</div>
            </div>
            <span className="badge available">available</span>
          </div>
        ))
      ) : (
        <div className="card"><p className="muted">Chưa có ưu đãi khả dụng.</p></div>
      )}

      {others.length ? (
        <>
          <div className="card" style={{ marginTop: 8 }}>
            <h2>Lịch sử</h2>
          </div>
          {others.map((r) => (
            <div className="reward" key={r.id}>
              <div>
                <b>{r.name}</b>
                <div className="muted" style={{ fontSize: 12, marginTop: 6 }}>
                  {r.status === 'redeemed' ? `Đã đổi: ${fmt(r.redeemed_at)}` : `Trạng thái: ${r.status}`}
                </div>
              </div>
              <span className={`badge ${r.status}`}>{r.status}</span>
            </div>
          ))}
        </>
      ) : null}
    </div>
  );
}
