import { useAuth } from '../auth';

export default function Account({ onGoInstall }) {
  const { user, logout } = useAuth();
  return (
    <div>
      <div className="card">
        <h2>Tài khoản</h2>
        <p style={{ marginTop: 10 }}><b>{user?.full_name}</b></p>
        <p className="muted">{user?.email}</p>
        <p className="muted">{user?.phone || 'Chưa có SĐT'}</p>
      </div>
      <div className="card">
        <h2>Cài ứng dụng</h2>
        <p className="muted" style={{ marginBottom: 12 }}>
          PWA: cài từ Chrome/Edge (Android) hoặc Safari → Thêm vào Màn hình chính (iOS). Không cần store.
        </p>
        <button type="button" className="btn" onClick={() => onGoInstall?.()}>
          Mở trang Cài app
        </button>
        <button type="button" className="btn ghost" style={{ marginTop: 10 }} onClick={logout}>
          Đăng xuất
        </button>
      </div>
    </div>
  );
}
