import { useEffect, useState } from 'react';

export default function Flash({ message, type = 'ok', onClear }) {
  const [visible, setVisible] = useState(Boolean(message));

  useEffect(() => {
    setVisible(Boolean(message));
    if (!message) return undefined;
    const t = setTimeout(() => {
      setVisible(false);
      onClear?.();
    }, 4000);
    return () => clearTimeout(t);
  }, [message, onClear]);

  if (!visible || !message) return null;
  return <div className={`flash ${type}`}>{message}</div>;
}
