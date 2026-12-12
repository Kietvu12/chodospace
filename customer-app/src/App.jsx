import { useCallback, useEffect, useState } from 'react';
import { useAuth } from './auth';
import AuthScreen from './components/AuthScreen';
import InstallBanner from './components/InstallBanner';
import Account from './pages/Account';
import Home from './pages/Home';
import InstallAppPage from './pages/InstallAppPage';
import Rewards from './pages/Rewards';

const TABS = [
  { id: 'home', label: 'QR' },
  { id: 'rewards', label: 'Ưu đãi' },
  { id: 'account', label: 'Tôi' },
  { id: 'install', label: 'Cài app' },
];

function readHashRoute() {
  const hash = (window.location.hash || '').replace(/^#\/?/, '');
  if (hash === 'install' || hash === 'cai-dat') return 'install';
  return null;
}

export default function App() {
  const { isCustomer, booting, logout } = useAuth();
  const [tab, setTab] = useState(() => readHashRoute() || 'home');
  const [error, setError] = useState('');

  useEffect(() => {
    const sync = () => {
      const route = readHashRoute();
      if (route) setTab(route);
    };
    window.addEventListener('hashchange', sync);
    sync();
    return () => window.removeEventListener('hashchange', sync);
  }, []);

  const goTab = useCallback((id) => {
    setError('');
    setTab(id);
    if (id === 'install') {
      // QR / “cài app” → trang cài chuyên dụng, không vào web app trước
      window.location.href = '/app/cai-dat.html';
      return;
    }
    if (window.location.hash.includes('install') || window.location.hash.includes('cai-dat')) {
      history.replaceState(null, '', `${window.location.pathname}${window.location.search}`);
    }
  }, []);

  const onError = useCallback((err) => {
    if (err?.status === 401) {
      logout();
      return;
    }
    setError(err.message || 'Có lỗi xảy ra');
  }, [logout]);

  if (booting) {
    return (
      <div className="auth-wrap">
        <div className="auth-card"><p className="sub">Đang tải…</p></div>
      </div>
    );
  }

  // Hash /install: màn cài full-screen (fallback), ưu tiên cai-dat.html từ QR
  if (tab === 'install') {
    return (
      <div className="install-shell">
        <InstallAppPage
          autoStart
          onOpenApp={() => {
            history.replaceState(null, '', '/app/');
            setTab('home');
          }}
        />
      </div>
    );
  }

  if (!isCustomer) {
    return <AuthScreen onGoInstall={() => { window.location.href = '/app/cai-dat.html'; }} />;
  }

  return (
    <div className="app-shell">
      <div className="top">
        <div className="brand">
          chōdo
          <span>Loyalty</span>
        </div>
      </div>
      <InstallBanner onGoInstall={() => { window.location.href = '/app/cai-dat.html'; }} />
      <div className="content">
        {error ? <div className="flash err">{error}</div> : null}
        {tab === 'home' ? <Home onError={onError} /> : null}
        {tab === 'rewards' ? <Rewards onError={onError} /> : null}
        {tab === 'account' ? <Account onGoInstall={() => { window.location.href = '/app/cai-dat.html'; }} /> : null}
      </div>
      <nav className="tabbar" style={{ gridTemplateColumns: 'repeat(4, 1fr)' }}>
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            className={tab === t.id ? 'active' : undefined}
            onClick={() => goTab(t.id)}
          >
            {t.label}
          </button>
        ))}
      </nav>
    </div>
  );
}
