import { useEffect, useState } from 'react';
import { api } from '../api';
import DataTable from '../components/DataTable';
import { fmtDate } from '../lib/format';

export default function Overview({ onError }) {
  const [stats, setStats] = useState({ customers: 0, staff: 0, rewards: 0, redemptions: 0 });
  const [events, setEvents] = useState([]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [users, customers, rewards, redemptions, stampEvents] = await Promise.all([
          api('/admin/users'),
          api('/admin/customers'),
          api('/admin/reward-types'),
          api('/admin/redemptions?limit=5'),
          api('/admin/stamp-events?limit=50'),
        ]);
        if (cancelled) return;
        setStats({
          customers: customers.customers.length,
          staff: users.users.filter((u) => u.role === 'staff' || u.role === 'admin').length,
          rewards: rewards.reward_types.length,
          redemptions: redemptions.redemptions.length,
        });
        setEvents(stampEvents.events);
      } catch (err) {
        onError?.(err);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [onError]);

  return (
    <section>
      <div className="panel-head">
        <div>
          <h2>Tổng quan</h2>
          <p>Nhịp vận hành loyalty hôm nay.</p>
        </div>
      </div>
      <div className="stats">
        <div className="stat"><span>Khách hàng</span><b>{stats.customers}</b></div>
        <div className="stat"><span>Tài khoản nội bộ</span><b>{stats.staff}</b></div>
        <div className="stat"><span>Ưu đãi catalog</span><b>{stats.rewards}</b></div>
        <div className="stat"><span>Đổi gần đây</span><b>{stats.redemptions}</b></div>
      </div>
      <div className="card">
        <p style={{ color: 'var(--muted)', fontSize: 14, marginBottom: 12 }}>Quét gần đây</p>
        <DataTable
          rows={events}
          columns={[
            { label: 'Thời gian', filter: true, value: (e) => fmtDate(e.created_at), cell: (e) => fmtDate(e.created_at) },
            {
              label: 'Khách',
              filter: true,
              value: (e) => `${e.customer_name} ${e.customer_email}`,
              cell: (e) => (
                <>
                  {e.customer_name}
                  <div style={{ color: 'var(--muted)', fontSize: 12 }}>{e.customer_email}</div>
                </>
              ),
            },
            {
              label: 'Stamp',
              filter: true,
              value: (e) => `${e.stamps_before} ${e.stamps_after} ${e.cycle_reset ? 'reset' : ''}`,
              cell: (e) => `${e.stamps_before} → ${e.stamps_after}${e.cycle_reset ? ' · reset' : ''}`,
            },
            { label: 'Staff', filter: true, value: (e) => e.staff_name, cell: (e) => e.staff_name },
          ]}
        />
      </div>
    </section>
  );
}
