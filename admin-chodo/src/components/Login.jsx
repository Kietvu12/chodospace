import { useState } from 'react';
import { useAuth } from '../auth';

export default function Login() {
  const { login } = useAuth();
  const [email, setEmail] = useState('admin@chodo.local');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  return (
    <div className="login-wrap">
      <form
        className="login-card"
        onSubmit={async (e) => {
          e.preventDefault();
          setError('');
          setLoading(true);
          try {
            await login(email.trim(), password);
          } catch (err) {
            setError(err.message || 'Đăng nhập thất bại');
          } finally {
            setLoading(false);
          }
        }}
      >
        <p className="eyebrow">CHŌDO · INTERNAL</p>
        <h1>Admin</h1>
        <p className="sub">Quản trị tài khoản, ưu đãi và lịch sử đổi thưởng.</p>
        {error ? <div className="flash err">{error}</div> : null}
        <div className="field">
          <label htmlFor="email">Email</label>
          <input id="email" type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <div className="field">
          <label htmlFor="password">Mật khẩu</label>
          <input id="password" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
        </div>
        <button className="btn" type="submit" style={{ width: '100%', marginTop: 8 }} disabled={loading}>
          {loading ? 'Đang đăng nhập…' : 'Đăng nhập'}
        </button>
      </form>
    </div>
  );
}
