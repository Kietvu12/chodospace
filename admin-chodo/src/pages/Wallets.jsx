import { useEffect, useState } from 'react';
import { api } from '../api';
import DataTable from '../components/DataTable';
import { badgeClass, fmtDate } from '../lib/format';

export default function Wallets({ onError }) {
  const [status, setStatus] = useState('');
  const [rows, setRows] = useState([]);

  useEffect(() => {
    const qs = status ? `?status=${encodeURIComponent(status)}` : '';
    api(`/admin/customer-rewards${qs}`)
      .then((data) => setRows(data.rewards))
      .catch((err) => onError?.(err));
  }, [status, onError]);

  return (
    <section>
      <div className="panel-head">
        <div>
          <h2>Ưu đãi khách hàng</h2>
          <p>Toàn bộ ví ưu đãi đã mở.</p>
        </div>
        <select value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">Tất cả</option>
          <option value="available">available</option>
          <option value="redeemed">redeemed</option>
          <option value="expired">expired</option>
          <option value="cancelled">cancelled</option>
        </select>
      </div>
      <DataTable
        rows={rows}
        columns={[
          {
            label: 'Khách',
            filter: true,
            value: (r) => `${r.customer_name} ${r.customer_email}`,
            cell: (r) => (
              <>
                {r.customer_name}
                <div style={{ color: 'var(--muted)' }}>{r.customer_email}</div>
              </>
            ),
          },
          {
            label: 'Ưu đãi',
            filter: true,
            value: (r) => `${r.name} ${r.code}`,
            cell: (r) => (
              <>
                {r.name}
                <div className="mono" style={{ color: 'var(--muted)' }}>{r.code}</div>
              </>
            ),
          },
          {
            label: 'Status',
            filter: true,
            value: (r) => r.status,
            cell: (r) => <span className={badgeClass(r.status)}>{r.status}</span>,
          },
          { label: 'Mở lúc', filter: true, value: (r) => fmtDate(r.unlocked_at), cell: (r) => fmtDate(r.unlocked_at) },
          { label: 'Hết hạn', filter: true, value: (r) => fmtDate(r.expires_at), cell: (r) => fmtDate(r.expires_at) },
          { label: 'Đổi lúc', filter: true, value: (r) => fmtDate(r.redeemed_at), cell: (r) => fmtDate(r.redeemed_at) },
        ]}
      />
    </section>
  );
}
