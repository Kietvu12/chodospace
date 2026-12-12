import { useCallback, useEffect, useState } from 'react';
import { api } from '../api';
import DataTable from '../components/DataTable';
import Modal from '../components/Modal';
import { badgeClass, badgeLabel } from '../lib/format';

const emptyForm = {
  code: '',
  name: '',
  description: '',
  unlock_at_stamps: 5,
  expires_in_days: 30,
  is_active: true,
};

export default function Rewards({ onError, onFlash }) {
  const [rows, setRows] = useState([]);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);

  const load = useCallback(async () => {
    const data = await api('/admin/reward-types');
    setRows(data.reward_types);
  }, []);

  useEffect(() => {
    load().catch((err) => onError?.(err));
  }, [load, onError]);

  function openCreate() {
    setEditing('create');
    setForm(emptyForm);
  }

  function openEdit(r) {
    setEditing(r);
    setForm({
      code: r.code,
      name: r.name,
      description: r.description || '',
      unlock_at_stamps: r.unlock_at_stamps,
      expires_in_days: r.expires_in_days ?? '',
      is_active: Boolean(r.is_active),
    });
  }

  return (
    <section>
      <div className="panel-head">
        <div>
          <h2>Ưu đãi</h2>
          <p>Catalog mốc stamp và hạn dùng.</p>
        </div>
        <button type="button" className="btn" onClick={openCreate}>+ Ưu đãi</button>
      </div>

      <DataTable
        rows={rows}
        columns={[
          { label: 'Code', filter: true, cls: 'mono', value: (r) => r.code, cell: (r) => r.code },
          {
            label: 'Ưu đãi',
            filter: true,
            value: (r) => `${r.name} ${r.description || ''}`,
            cell: (r) => (
              <>
                {r.name}
                <div style={{ color: 'var(--muted)' }}>{r.description || ''}</div>
              </>
            ),
          },
          { label: 'Mốc', filter: true, value: (r) => r.unlock_at_stamps, cell: (r) => r.unlock_at_stamps },
          {
            label: 'Hạn',
            filter: true,
            value: (r) => (r.expires_in_days == null ? 'Không hạn' : `${r.expires_in_days} ngày`),
            cell: (r) => (r.expires_in_days == null ? 'Không hạn' : `${r.expires_in_days} ngày`),
          },
          {
            label: 'Active',
            filter: true,
            value: (r) => (r.is_active ? 'active' : 'inactive'),
            cell: (r) => <span className={badgeClass(Boolean(r.is_active))}>{badgeLabel(Boolean(r.is_active))}</span>,
          },
          {
            label: '',
            filter: false,
            cell: (r) => (
              <div className="row-actions">
                <button type="button" className="btn ghost" onClick={() => openEdit(r)}>Sửa</button>
              </div>
            ),
          },
        ]}
      />

      {editing ? (
        <Modal title={editing === 'create' ? 'Tạo ưu đãi' : 'Sửa ưu đãi'} onClose={() => setEditing(null)}>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const body = {
                code: form.code,
                name: form.name,
                description: form.description,
                unlock_at_stamps: Number(form.unlock_at_stamps),
                expires_in_days: form.expires_in_days === '' ? null : Number(form.expires_in_days),
                is_active: Boolean(form.is_active),
              };
              try {
                if (editing === 'create') {
                  await api('/admin/reward-types', { method: 'POST', body: JSON.stringify(body) });
                  onFlash?.('Đã tạo ưu đãi');
                } else {
                  await api(`/admin/reward-types/${editing.id}`, { method: 'PATCH', body: JSON.stringify(body) });
                  onFlash?.('Đã cập nhật ưu đãi');
                }
                setEditing(null);
                await load();
              } catch (err) {
                onError?.(err);
              }
            }}
          >
            <div className="form-grid">
              <div className="field">
                <label>Code</label>
                <input required value={form.code} readOnly={editing !== 'create'} onChange={(e) => setForm({ ...form, code: e.target.value })} />
              </div>
              <div className="field">
                <label>Tên</label>
                <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </div>
              <div className="field full">
                <label>Mô tả</label>
                <textarea rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </div>
              <div className="field">
                <label>Mốc stamp</label>
                <input type="number" min={1} required value={form.unlock_at_stamps} onChange={(e) => setForm({ ...form, unlock_at_stamps: e.target.value })} />
              </div>
              <div className="field">
                <label>Hết hạn (ngày)</label>
                <input type="number" min={1} placeholder="trống = không hạn" value={form.expires_in_days} onChange={(e) => setForm({ ...form, expires_in_days: e.target.value })} />
              </div>
              <div className="field">
                <label>Active</label>
                <select value={form.is_active ? '1' : '0'} onChange={(e) => setForm({ ...form, is_active: e.target.value === '1' })}>
                  <option value="1">Có</option>
                  <option value="0">Không</option>
                </select>
              </div>
            </div>
            <div className="form-actions">
              <button type="button" className="btn ghost" onClick={() => setEditing(null)}>Hủy</button>
              <button className="btn" type="submit">Lưu</button>
            </div>
          </form>
        </Modal>
      ) : null}
    </section>
  );
}
