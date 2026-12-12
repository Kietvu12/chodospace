import { useCallback, useState } from 'react';
import { useAuth } from './auth';
import Flash from './components/Flash';
import Layout from './components/Layout';
import Login from './components/Login';
import Accounts from './pages/Accounts';
import CustomerApp from './pages/CustomerApp';
import Customers from './pages/Customers';
import Overview from './pages/Overview';
import Redemptions from './pages/Redemptions';
import Rewards from './pages/Rewards';
import Settings from './pages/Settings';
import Wallets from './pages/Wallets';

export default function App() {
  const { isAdmin, booting, logout } = useAuth();
  const [view, setView] = useState('overview');
  const [flash, setFlash] = useState(null);

  const onFlash = useCallback((message, type = 'ok') => {
    setFlash({ message, type });
  }, []);

  const onError = useCallback(
    (err) => {
      if (err?.status === 401) {
        logout();
        return;
      }
      onFlash(err.message || 'Có lỗi xảy ra', 'err');
    },
    [logout, onFlash],
  );

  if (booting) {
    return <div className="login-wrap"><div className="login-card"><p className="sub">Đang tải…</p></div></div>;
  }

  if (!isAdmin) return <Login />;

  return (
    <Layout view={view} onChangeView={setView}>
      <Flash message={flash?.message} type={flash?.type} onClear={() => setFlash(null)} />
      {view === 'overview' ? <Overview onError={onError} /> : null}
      {view === 'accounts' ? <Accounts onError={onError} onFlash={onFlash} /> : null}
      {view === 'rewards' ? <Rewards onError={onError} onFlash={onFlash} /> : null}
      {view === 'customers' ? <Customers onError={onError} /> : null}
      {view === 'wallets' ? <Wallets onError={onError} /> : null}
      {view === 'redemptions' ? <Redemptions onError={onError} /> : null}
      {view === 'customer-app' ? <CustomerApp /> : null}
      {view === 'settings' ? <Settings onError={onError} onFlash={onFlash} /> : null}
    </Layout>
  );
}
