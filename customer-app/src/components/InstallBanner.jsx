import usePwaInstall from '../hooks/usePwaInstall';

export default function InstallBanner({ onGoInstall }) {
  const { installed, canPrompt } = usePwaInstall();
  if (installed) return null;

  return (
    <div className="install-banner">
      <p>
        {canPrompt
          ? 'Cài chōdo ra màn hình chính — mở như app, không cần store.'
          : 'Cài app PWA: icon trên home, full-screen. Xem hướng dẫn.'}
      </p>
      <button type="button" className="btn" onClick={() => onGoInstall?.()}>
        Cài app
      </button>
    </div>
  );
}
