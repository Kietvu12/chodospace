import { useCallback, useEffect, useMemo, useState } from 'react';

function detectPlatform() {
  const ua = navigator.userAgent || '';
  const isIOS = /iphone|ipad|ipod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isAndroid = /android/i.test(ua);
  const isStandalone =
    window.matchMedia('(display-mode: standalone)').matches ||
    window.matchMedia('(display-mode: fullscreen)').matches ||
    window.navigator.standalone === true;
  return { isIOS, isAndroid, isStandalone };
}

function readGlobalDeferred() {
  return window.__chodoPwaDeferred || null;
}

export default function usePwaInstall() {
  const [deferred, setDeferred] = useState(() => readGlobalDeferred());
  const [installed, setInstalled] = useState(false);
  const platform = useMemo(() => detectPlatform(), []);

  useEffect(() => {
    if (platform.isStandalone) setInstalled(true);

    const sync = () => setDeferred(readGlobalDeferred());
    const onPrompt = (e) => {
      e.preventDefault();
      window.__chodoPwaDeferred = e;
      setDeferred(e);
    };
    const onInstalled = () => {
      window.__chodoPwaDeferred = null;
      setInstalled(true);
      setDeferred(null);
    };

    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);
    window.addEventListener('chodo-pwa-deferred', sync);
    sync();
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt);
      window.removeEventListener('appinstalled', onInstalled);
      window.removeEventListener('chodo-pwa-deferred', sync);
    };
  }, [platform.isStandalone]);

  const promptInstall = useCallback(async () => {
    const event = deferred || readGlobalDeferred();
    if (!event) return { ok: false, reason: 'unavailable' };
    try {
      event.prompt();
      const choice = await event.userChoice;
      window.__chodoPwaDeferred = null;
      setDeferred(null);
      if (choice.outcome === 'accepted') {
        setInstalled(true);
        return { ok: true };
      }
      return { ok: false, reason: 'dismissed' };
    } catch {
      return { ok: false, reason: 'error' };
    }
  }, [deferred]);

  return {
    ...platform,
    canPrompt: Boolean(deferred),
    installed,
    promptInstall,
  };
}
