import { useCallback, useEffect, useState } from 'react';
import { api } from '../api';
import DataTable from '../components/DataTable';
import Modal from '../components/Modal';
import { badgeClass, badgeLabel, fmtDate } from '../lib/format';

export default function Accounts({ onError, onFlash }) {
  const [role, setRole] = useState('');
  const [users, setUsers] = useState([]);
  const [openCreate, setOpenCreate] = useState(false);
  const [form, setForm] = useState({ full_name: '', email: '', phone: '', password: '', role: 'staff' });

  const load = useCallback(async () => {
    const qs = role ? `?role=${encodeURIComponent(role)}` : '';
    const data = await api(`/admin/users${qs}`);
    setUsers(data.users);
  }, [role]);

  useEffect(() => {
    load().catch((err) => onError?.(err));
  }, [load, onError]);

  return (
    <section>
      <div className="panel-head">
        <div>
          <h2>Tài khoản</h2>
          <p>Staff / admin nội bộ.</p>
        </div>
        <div className="toolbar">
          <select value={role} onChange={(e) => setRole(e.target.value)}>
            <option value="">Tất cả role</option>
            <option value="admin">admin</option>
            <option value="staff">staff</option>
            <option value="customer">customer</option>
          </select>
          <button type="button" className="btn" onClick={() => setOpenCreate(true)}>+ Tài khoản</button>
        </div>
      </div>

      <DataTable
        rows={users}
        columns={[
          {
            label: 'Người dùng',
            filter: true,
            value: (u) => `${u.full_name} ${u.email}`,
            cell: (u) => (
              <>
                {u.full_name}
                <div style={{ color: 'var(--muted)' }}>{u.email}</div>
              </>
            ),
          },
          { label: 'Phone', filter: true, value: (u) => u.phone || '', cell: (u) => u.phone || '—' },
          { label: 'Role', filter: true, value: (u) => u.role, cell: (u) => <span className="badge">{u.role}</span> },
          {
            label: 'Trạng thái',
            filter: true,
            value: (u) => (u.is_active ? 'active' : 'inactive'),
            cell: (u) => <span className={badgeClass(u.is_active)}>{badgeLabel(u.is_active)}</span>,
          },
          { label: 'Tạo lúc', filter: true, value: (u) => fmtDate(u.created_at), cell: (u) => fmtDate(u.created_at) },
          {
            label: '',
            filter: false,
            cell: (u) => (
              <div className="row-actions">
                <button
                  type="button"
                  className="btn ghost"
                  onClick={async () => {
                    try {
                      await api(`/admin/users/${u.id}`, {
                        method: 'PATCH',
                        body: JSON.stringify({ is_active: !u.is_active }),
                      });
                      onFlash?.('Đã cập nhật tài khoản');
                      await load();
                    } catch (err) {
                      onError?.(err);
                    }
                  }}
                >
                  {u.is_active ? 'Tắt' : 'Bật'}
                </button>
              </div>
            ),
          },
        ]}
      />

      {openCreate ? (
        <Modal title="Tạo tài khoản staff/admin" onClose={() => setOpenCreate(false)}>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              try {
                const body = { ...form };
                if (!body.phone) delete body.phone;
                await api('/admin/users', { method: 'POST', body: JSON.stringify(body) });
                setOpenCreate(false);
                setForm({ full_name: '', email: '', phone: '', password: '', role: 'staff' });
                onFlash?.('Đã tạo tài khoản');
                await load();
              } catch (err) {
                onError?.(err);
              }
            }}
          >
            <div className="form-grid">
              <div className="field full">
                <label>Họ tên</label>
                <input required value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} />
              </div>
              <div className="field">
                <label>Email</label>
                <input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
              </div>
              <div className="field">
                <label>Phone</label>
                <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
              </div>
              <div className="field">
                <label>Password</label>
                <input type="password" minLength={6} required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
              </div>
              <div className="field">
                <label>Role</label>
                <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
                  <option value="staff">staff</option>
                  <option value="admin">admin</option>
                </select>
              </div>
            </div>
            <div className="form-actions">
              <button type="button" className="btn ghost" onClick={() => setOpenCreate(false)}>Hủy</button>
              <button className="btn" type="submit">Tạo</button>
            </div>
          </form>
        </Modal>
      ) : null}
    </section>
  );
}
