import { useEffect, useMemo, useRef, useState } from 'react';

const PAGE_SIZE_OPTIONS = [10, 20, 50, 100];
const FUNNEL_PATH = 'M3 5h18l-7 8v5l-4 2v-7L3 5z';

function colValue(col, row) {
  if (col.value) return String(col.value(row) ?? '').trim();
  return '';
}

function uniqueValueCounts(rows, col) {
  const map = new Map();
  for (const row of rows) {
    const v = colValue(col, row) || '(trống)';
    map.set(v, (map.get(v) || 0) + 1);
  }
  return [...map.entries()]
    .map(([value, count]) => ({ value, count }))
    .sort((a, b) => a.value.localeCompare(b.value, 'vi', { numeric: true }));
}

function pageWindow(current, total) {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const pages = new Set([1, total, current - 1, current, current + 1]);
  if (current <= 3) [2, 3, 4].forEach((p) => pages.add(p));
  if (current >= total - 2) [total - 3, total - 2, total - 1].forEach((p) => pages.add(p));
  return [...pages].filter((p) => p >= 1 && p <= total).sort((a, b) => a - b);
}

function FilterPop({ col, rows, applied, alignRight, onApply, onClear, onClose }) {
  const options = useMemo(() => uniqueValueCounts(rows, col), [rows, col]);
  const [search, setSearch] = useState('');
  const [draft, setDraft] = useState(() => {
    if (applied && applied.size) return new Set(applied);
    return new Set(options.map((o) => o.value));
  });
  const rootRef = useRef(null);

  useEffect(() => {
    const onDoc = (e) => {
      if (rootRef.current && !rootRef.current.contains(e.target)) onClose?.();
    };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, [onClose]);

  const shown = options.filter((o) => !search.trim() || o.value.toLowerCase().includes(search.trim().toLowerCase()));
  const allChecked = shown.length > 0 && shown.every((o) => draft.has(o.value));

  return (
    <div className={`filter-pop${alignRight ? ' right' : ''}`} ref={rootRef}>
      <input
        className="fp-search"
        placeholder="Tìm giá trị..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        autoFocus
      />
      <label className="fp-all">
        <input
          type="checkbox"
          checked={allChecked}
          onChange={(e) => {
            const next = new Set(draft);
            if (e.target.checked) shown.forEach((o) => next.add(o.value));
            else shown.forEach((o) => next.delete(o.value));
            setDraft(next);
          }}
        />
        Chọn tất cả
      </label>
      <div className="fp-list">
        {shown.length ? (
          shown.map((o) => (
            <label className="fp-item" key={o.value}>
              <input
                type="checkbox"
                checked={draft.has(o.value)}
                onChange={(e) => {
                  const next = new Set(draft);
                  if (e.target.checked) next.add(o.value);
                  else next.delete(o.value);
                  setDraft(next);
                }}
              />
              <span className="val" title={o.value}>{o.value}</span>
              <span className="cnt">{o.count}</span>
            </label>
          ))
        ) : (
          <div style={{ padding: 12, color: 'var(--muted)', fontSize: 13 }}>Không có giá trị</div>
        )}
      </div>
      <div className="fp-foot">
        <button type="button" className="fp-clear" onClick={onClear}>Xóa lọc</button>
        <button
          type="button"
          className="btn fp-apply"
          onClick={() => {
            if (draft.size === 0 || draft.size === options.length) onApply(null);
            else onApply(new Set(draft));
          }}
        >
          Áp dụng
        </button>
      </div>
    </div>
  );
}

export default function DataTable({ columns, rows }) {
  const [filters, setFilters] = useState({});
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [openCol, setOpenCol] = useState(null);
  const [alignRight, setAlignRight] = useState(false);
  const thRefs = useRef({});

  const filtered = useMemo(
    () =>
      rows.filter((row) =>
        columns.every((col, i) => {
          if (!col.filter) return true;
          const selected = filters[i];
          if (!selected || !selected.size) return true;
          const v = colValue(col, row) || '(trống)';
          return selected.has(v);
        }),
      ),
    [rows, columns, filters],
  );

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize) || 1);
  const safePage = Math.min(Math.max(page, 1), totalPages);
  const start = (safePage - 1) * pageSize;
  const pageRows = filtered.slice(start, start + pageSize);
  const pages = pageWindow(safePage, totalPages);

  useEffect(() => {
    if (page !== safePage) setPage(safePage);
  }, [page, safePage]);

  return (
    <div className="table-block">
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              {columns.map((col, i) => (
                <th
                  key={`${col.label}-${i}`}
                  ref={(el) => {
                    thRefs.current[i] = el;
                  }}
                >
                  {col.filter ? (
                    <span className="th-inner">
                      <span className="th-label">{col.label}</span>
                      <button
                        type="button"
                        className={`funnel-btn${filters[i]?.size ? ' active' : ''}${openCol === i ? ' open' : ''}`}
                        aria-label={`Lọc cột ${col.label}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          if (openCol === i) {
                            setOpenCol(null);
                            return;
                          }
                          const rect = thRefs.current[i]?.getBoundingClientRect();
                          setAlignRight(Boolean(rect && rect.left > window.innerWidth - 300));
                          setOpenCol(i);
                        }}
                      >
                        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                          <path d={FUNNEL_PATH} stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
                        </svg>
                      </button>
                      {openCol === i ? (
                        <FilterPop
                          col={col}
                          rows={rows}
                          applied={filters[i]}
                          alignRight={alignRight}
                          onClose={() => setOpenCol(null)}
                          onClear={() => {
                            setFilters((prev) => ({ ...prev, [i]: null }));
                            setPage(1);
                            setOpenCol(null);
                          }}
                          onApply={(next) => {
                            setFilters((prev) => ({ ...prev, [i]: next }));
                            setPage(1);
                            setOpenCol(null);
                          }}
                        />
                      ) : null}
                    </span>
                  ) : (
                    col.label
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {pageRows.length ? (
              pageRows.map((row, idx) => (
                <tr key={row.id ?? idx}>
                  {columns.map((col, i) => (
                    <td key={`${i}-${col.label}`} className={col.cls || undefined}>
                      {typeof col.cell === 'function' ? col.cell(row) : colValue(col, row)}
                    </td>
                  ))}
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={columns.length} style={{ textAlign: 'center', color: 'var(--muted)', padding: 28 }}>
                  Không có dữ liệu
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="pager">
        <select
          className="pager-size"
          value={pageSize}
          onChange={(e) => {
            setPageSize(Number(e.target.value) || 20);
            setPage(1);
          }}
        >
          {PAGE_SIZE_OPTIONS.map((n) => (
            <option key={n} value={n}>{n}/trang</option>
          ))}
        </select>
        <button type="button" className="pager-btn" disabled={safePage <= 1} onClick={() => setPage(safePage - 1)}>‹</button>
        {pages.map((p, idx) => {
          const prev = pages[idx - 1];
          return (
            <span key={p} style={{ display: 'inline-flex', gap: 8 }}>
              {prev && p - prev > 1 ? <span style={{ color: 'var(--muted)', padding: '0 2px' }}>…</span> : null}
              <button
                type="button"
                className={`pager-btn${p === safePage ? ' current' : ''}`}
                onClick={() => setPage(p)}
              >
                {p}
              </button>
            </span>
          );
        })}
        <button type="button" className="pager-btn" disabled={safePage >= totalPages} onClick={() => setPage(safePage + 1)}>›</button>
      </div>
    </div>
  );
}
