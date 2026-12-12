import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.jsx';
import { AuthProvider } from './auth.jsx';
import './styles.css';

// Giữ beforeinstallprompt sớm — dùng cho luồng “Cài ngay”
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  window.__chodoPwaDeferred = e;
  window.dispatchEvent(new Event('chodo-pwa-deferred'));
});

// Service worker: cache / offline một phần + cập nhật tự động (production HTTPS)
registerSW({ immediate: true });

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <AuthProvider>
      <App />
    </AuthProvider>
  </StrictMode>,
);
