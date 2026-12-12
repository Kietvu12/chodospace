import { useEffect, useState } from 'react';
import { api } from '../api';
import DataTable from '../components/DataTable';
import { badgeClass, badgeLabel } from '../lib/format';

export default function Customers({ onError }) {
  const [rows, setRows] = useState([]);

  useEffect(() => {
    api('/admin/customers')
      .then((data) => setRows(data.customers))
      .catch((err) => onError?.(err));
  }, [onError]);

  return (
    <section>
      <div className="panel-head">
        <div>
          <h2>Khách hàng</h2>
          <p>QR, stamp hiện tại và ví ưu đãi.</p>
        </div>
      </div>
      <DataTable
        rows={rows}
        columns={[
          {
            label: 'Khách',
            filter: true,
            value: (c) => `${c.full_name} ${c.email}`,
            cell: (c) => (
              <>
                {c.full_name}
                <div style={{ color: 'var(--muted)' }}>{c.email}</div>
              </>
            ),
          },
          { label: 'Phone', filter: true, value: (c) => c.phone || '', cell: (c) => c.phone || '—' },
          { label: 'QR', filter: true, cls: 'mono', value: (c) => c.qr_token, cell: (c) => c.qr_token },
          { label: 'Stamp', filter: true, value: (c) => c.current_stamps, cell: (c) => c.current_stamps },
          { label: 'Lifetime', filter: true, value: (c) => c.lifetime_stamps, cell: (c) => c.lifetime_stamps },
          {
            label: 'Ví (còn/đã đổi)',
            filter: true,
            value: (c) => `${c.available_rewards} ${c.redeemed_rewards}`,
            cell: (c) => `${c.available_rewards} / ${c.redeemed_rewards}`,
          },
          {
            label: 'Status',
            filter: true,
            value: (c) => (c.is_active ? 'active' : 'inactive'),
            cell: (c) => <span className={badgeClass(c.is_active)}>{badgeLabel(c.is_active)}</span>,
          },
        ]}
      />
    </section>
  );
}
