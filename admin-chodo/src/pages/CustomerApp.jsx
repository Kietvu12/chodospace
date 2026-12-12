import { useMemo, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';

const APP_URL = `${window.location.origin}/app/`;
const INSTALL_URL = `${window.location.origin}/app/cai-dat.html`;

export default function CustomerApp() {
  const [copied, setCopied] = useState('');
  const qrValue = useMemo(() => INSTALL_URL, []);

  async function copy(text, key) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(key);
      setTimeout(() => setCopied(''), 2000);
    } catch {
      setCopied('fail');
    }
  }

  return (
    <section>
      <div className="panel-head">
        <div>
          <h2>App khách hàng</h2>
          <p>Quét QR → màn “Đang bắt đầu cài đặt” → cài PWA (không vào dùng web trước).</p>
        </div>
      </div>

      <div className="stats">
        <div className="stat"><span>Hình thức</span><b style={{ fontSize: 16 }}>PWA cài ngay</b></div>
        <div className="stat"><span>Store</span><b style={{ fontSize: 16 }}>Không cần</b></div>
        <div className="stat"><span>APK / IPA</span><b style={{ fontSize: 16 }}>Không</b></div>
        <div className="stat"><span>Link cài</span><b style={{ fontSize: 16 }}>/app/cai-dat.html</b></div>
      </div>

      <div className="app-download-grid" style={{ display: 'grid', gridTemplateColumns: 'minmax(240px,320px) 1fr', gap: 18 }}>
        <div className="card" style={{ textAlign: 'center' }}>
          <p style={{ color: 'var(--muted)', fontSize: 13, marginBottom: 12 }}>
            Quét QR → <b>bắt đầu cài</b>
          </p>
          <div style={{ display: 'grid', placeItems: 'center', background: '#fff', border: '1px solid var(--rule)', padding: 16 }}>
            <QRCodeSVG value={qrValue} size={220} includeMargin />
          </div>
          <p style={{ color: 'var(--muted)', fontSize: 12, marginTop: 10, wordBreak: 'break-all' }}>{INSTALL_URL}</p>
        </div>

        <div className="card">
          <h3 style={{ margin: '0 0 10px', fontSize: 20 }}>Luồng khi khách quét</h3>
          <p style={{ color: 'var(--muted)', fontSize: 14, marginBottom: 14 }}>
            Mở trang cài chuyên dụng → hiện <b>Đang bắt đầu cài đặt…</b> → Chrome hiện hộp thoại cài
            (có thể cần chạm <b>Cài ngay</b> một lần). Không đưa vào web app trước.
          </p>

          <div className="toolbar" style={{ marginBottom: 12, flexWrap: 'wrap' }}>
            <a className="btn" href={INSTALL_URL} target="_blank" rel="noreferrer">Mở trang cài</a>
            <button type="button" className="btn ghost" onClick={() => copy(INSTALL_URL, 'install')}>
              {copied === 'install' ? 'Đã copy' : 'Copy link cài'}
            </button>
            <a className="btn ghost" href={APP_URL} target="_blank" rel="noreferrer">Mở app (sau khi cài)</a>
          </div>

          <div style={{ borderTop: '1px solid var(--rule)', paddingTop: 14 }}>
            <p style={{ fontSize: 13, color: 'var(--muted)', marginBottom: 8 }}>
              <b style={{ color: 'var(--navy)' }}>Android:</b> hộp thoại Cài đặt ứng dụng / nút Cài ngay
            </p>
            <p style={{ fontSize: 13, color: 'var(--muted)' }}>
              <b style={{ color: 'var(--navy)' }}>iPhone:</b> Safari → Share → Thêm vào Màn hình chính
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
