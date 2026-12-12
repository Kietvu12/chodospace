export function fmtDate(v) {
  if (!v) return '—';
  const d = new Date(v);
  if (Number.isNaN(d.getTime())) return String(v);
  return d.toLocaleString('vi-VN', { hour12: false });
}

export function badgeClass(status) {
  const s = String(status ?? '');
  if (s === '1' || s === 'true' || status === true) return 'badge on';
  if (s === '0' || s === 'false' || status === false) return 'badge off';
  return `badge ${s}`;
}

export function badgeLabel(status) {
  if (status === true || status === 1 || status === '1') return 'active';
  if (status === false || status === 0 || status === '0') return 'inactive';
  return String(status ?? '');
}
