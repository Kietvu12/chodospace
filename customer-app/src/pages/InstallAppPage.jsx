import { useEffect, useRef, useState } from 'react';
import usePwaInstall from '../hooks/usePwaInstall';

/**
 * Luồng cài PWA: ưu tiên kích hoạt cài, không đưa vào dùng web trước.
 * Chrome bắt buộc có gesture → nút lớn / chạm để gọi prompt().
 */
export default function InstallAppPage({ onOpenApp, autoStart = true }) {
  const { isIOS, isAndroid, canPrompt, installed, promptInstall } = usePwaInstall();
  const [phase, setPhase] = useState(installed ? 'done' : 'starting');
  const [note, setNote] = useState('Đang bắt đầu cài đặt…');
  const tried = useRef(false);

  useEffect(() => {
    if (installed) {
      setPhase('done');
      return;
    }
    if (isIOS) {
      setPhase('ios');
      return;
    }
    if (!autoStart) return;

    setPhase('starting');
    setNote('Đang bắt đầu cài đặt…');

    let cancelled = false;
    const timer = setTimeout(() => {
      if (cancelled || tried.current || installed) return;
      if (!canPrompt) {
        setPhase('manual');
        setNote(
          isAndroid
            ? 'Chrome: menu ⋮ → Cài đặt ứng dụng / Thêm vào màn hình chính.'
            : 'Mở trên điện thoại Chrome/Edge để cài app.',
        );
      }
    }, 4500);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [autoStart, canPrompt, installed, isAndroid, isIOS]);

  useEffect(() => {
    if (!autoStart || !canPrompt || installed || isIOS || tried.current) return;
    tried.current = true;
    setPhase('ready');
    setNote('Sẵn sàng — đang mở hộp thoại cài…');
    promptInstall().then((result) => {
      if (result.ok) {
        setPhase('done');
        setNote('Đã cài xong.');
      } else if (result.reason === 'dismissed') {
        setPhase('ready');
        setNote('Bạn đã hủy. Bấm Cài ngay để thử lại.');
        tried.current = false;
      } else {
        setPhase('ready');
        setNote('Chạm nút Cài ngay để hoàn tất (Chrome cần một chạm).');
        tried.current = false;
      }
    });
  }, [autoStart, canPrompt, installed, isIOS, promptInstall]);

  async function onInstallClick() {
    setNote('Đang mở hộp thoại cài…');
    const result = await promptInstall();
    if (result.ok) {
      setPhase('done');
      setNote('Đã cài xong.');
    } else if (result.reason === 'dismissed') {
      setNote('Bạn đã hủy. Bấm lại để cài.');
    } else {
      setPhase('manual');
      setNote(
        isAndroid
          ? 'Chrome: menu ⋮ → Cài đặt ứng dụng / Thêm vào màn hình chính.'
          : 'Trình duyệt chưa sẵn sàng cài. Thử lại trên Chrome Android.',
      );
    }
  }

  if (phase === 'done' || installed) {
    return (
      <div className="install-splash">
        <p className="eyebrow">chōdo</p>
        <h1>Đã cài trên máy</h1>
        <p>Mở icon chōdo ngoài màn hình chính để dùng như app.</p>
        <button type="button" className="btn" onClick={() => onOpenApp?.()}>Mở app</button>
      </div>
    );
  }

  if (phase === 'ios') {
    return (
      <div className="install-splash">
        <p className="eyebrow">Đang cài · iPhone</p>
        <h1>Thêm vào Màn hình chính</h1>
        <ol className="ios-steps">
          <li>Mở bằng <b>Safari</b></li>
          <li>Bấm <b>Chia sẻ</b></li>
          <li>Chọn <b>Thêm vào Màn hình chính</b></li>
          <li>Tên <b>chōdo</b> → Thêm</li>
        </ol>
      </div>
    );
  }

  return (
    <div className="install-splash">
      <p className="eyebrow">chōdo · Cài ứng dụng</p>
      {phase === 'starting' ? <div className="install-spinner" aria-hidden="true" /> : null}
      <h1>{phase === 'starting' ? 'Đang bắt đầu cài đặt…' : 'Cài chōdo về máy'}</h1>
      <p>{note}</p>
      <button type="button" className="btn install-cta" onClick={onInstallClick}>
        {canPrompt ? 'Cài ngay' : 'Chạm để cài ngay'}
      </button>
      {phase === 'manual' ? (
        <p className="muted" style={{ marginTop: 14, fontSize: 13 }}>{note}</p>
      ) : (
        <p className="muted" style={{ marginTop: 14, fontSize: 13 }}>
          Không vào dùng web trước — hoàn tất cài để có icon trên home.
        </p>
      )}
    </div>
  );
}
