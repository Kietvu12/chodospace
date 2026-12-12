import { useAuth } from '../auth';

const NAV = [
  { id: 'overview', label: 'Tổng quan' },
  { id: 'accounts', label: 'Tài khoản' },
  { id: 'rewards', label: 'Ưu đãi' },
  { id: 'customers', label: 'Khách hàng' },
  { id: 'wallets', label: 'Ưu đãi khách' },
  { id: 'redemptions', label: 'Lịch sử đổi' },
  { id: 'customer-app', label: 'App khách' },
  { id: 'settings', label: 'Chu kỳ stamp' },
];

export default function Layout({ view, onChangeView, children }) {
  const { user, logout } = useAuth();

  return (
    <div className="shell">
      <header className="topbar">
        <div className="topbar-inner">
          <div className="brand">
            <strong>chōdo</strong>
            <span>Admin</span>
          </div>
          <div className="top-actions">
            <span className="who">{user?.full_name} · {user?.role}</span>
            <button type="button" className="btn ghost" onClick={logout}>Đăng xuất</button>
          </div>
        </div>
      </header>

      <div className="layout">
        <nav className="side">
          {NAV.map((item) => (
            <button
              key={item.id}
              type="button"
              className={view === item.id ? 'active' : undefined}
              onClick={() => onChangeView(item.id)}
            >
              {item.label}
            </button>
          ))}
        </nav>
        <main className="panel">{children}</main>
      </div>
    </div>
  );
}
