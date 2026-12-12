import { useState } from 'react';
import { useAuth } from '../auth';

export default function AuthScreen({ onGoInstall }) {
  const { login, register } = useAuth();
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({
    email: '',
    password: '',
    full_name: '',
    phone: '',
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  return (
    <div className="auth-wrap">
      <form
        className="auth-card"
        onSubmit={async (e) => {
          e.preventDefault();
          setError('');
          setLoading(true);
          try {
            if (mode === 'login') {
              await login(form.email.trim(), form.password);
            } else {
              await register({
                email: form.email.trim(),
                password: form.password,
                full_name: form.full_name.trim(),
                phone: form.phone.trim() || undefined,
              });
            }
          } catch (err) {
            setError(err.message || 'Thất bại');
          } finally {
            setLoading(false);
          }
        }}
      >
        <p className="muted" style={{ letterSpacing: '.12em', textTransform: 'uppercase', fontSize: 11 }}>chōdo loyalty</p>
        <h1>{mode === 'login' ? 'Đăng nhập' : 'Đăng ký'}</h1>
        <p className="sub">Giữ QR của bạn sẵn sàng mỗi lần ghé quán.</p>
        {error ? <div className="flash err">{error}</div> : null}

        {mode === 'register' ? (
          <>
            <div className="field">
              <label>Họ tên</label>
              <input required value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} />
            </div>
            <div className="field">
              <label>Số điện thoại</label>
              <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            </div>
          </>
        ) : null}

        <div className="field">
          <label>Email</label>
          <input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        </div>
        <div className="field">
          <label>Mật khẩu</label>
          <input type="password" minLength={6} required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
        </div>
        <button className="btn" type="submit" disabled={loading}>
          {loading ? 'Đang xử lý…' : mode === 'login' ? 'Đăng nhập' : 'Tạo tài khoản'}
        </button>
        <div className="switch">
          {mode === 'login' ? (
            <>Chưa có tài khoản? <button type="button" onClick={() => setMode('register')}>Đăng ký</button></>
          ) : (
            <>Đã có tài khoản? <button type="button" onClick={() => setMode('login')}>Đăng nhập</button></>
          )}
        </div>
        {onGoInstall ? (
          <p className="sub" style={{ marginTop: 16 }}>
            Muốn icon trên home?{' '}
            <button type="button" className="linkish" onClick={onGoInstall}>Cài ứng dụng (PWA)</button>
          </p>
        ) : null}
      </form>
    </div>
  );
}
