import { useEffect, useState } from 'react';
import { api } from '../api';
import DataTable from '../components/DataTable';
import { fmtDate } from '../lib/format';

export default function Redemptions({ onError }) {
  const [rows, setRows] = useState([]);

  useEffect(() => {
    api('/admin/redemptions?limit=300')
      .then((data) => setRows(data.redemptions))
      .catch((err) => onError?.(err));
  }, [onError]);

  return (
    <section>
      <div className="panel-head">
        <div>
          <h2>Lịch sử đổi thưởng</h2>
          <p>Các ưu đãi đã được staff xác nhận đổi.</p>
        </div>
      </div>
      <DataTable
        rows={rows}
        columns={[
          { label: 'Đổi lúc', filter: true, value: (r) => fmtDate(r.redeemed_at), cell: (r) => fmtDate(r.redeemed_at) },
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
                {r.name}{' '}
                <span className="mono" style={{ color: 'var(--muted)' }}>{r.code}</span>
              </>
            ),
          },
          { label: 'Staff', filter: true, value: (r) => r.staff_name || '', cell: (r) => r.staff_name || '—' },
          { label: 'QR', filter: true, cls: 'mono', value: (r) => r.qr_token, cell: (r) => r.qr_token },
        ]}
      />
    </section>
  );
}
