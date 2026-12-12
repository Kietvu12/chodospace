# chōdo Admin (React)

Admin UI cho hệ thống tích điểm, Vite + React.

## Dev

```bash
cd admin-chodo
npm install
npm run dev
```

Mở `http://localhost:5173/admin-chodo/` (proxy `/api` → `127.0.0.1:3040`).

## Build / deploy

```bash
npm run build
```

Output: `admin-chodo/dist/` — nginx serve tại `https://chodo.space/admin-chodo/`.

## Cấu trúc

```
src/
  api.js              # fetch helper
  auth.jsx            # session / login
  components/         # Layout, DataTable, Modal, Login, Flash
  pages/              # Overview, Accounts, Rewards, ...
  styles.css          # UI chōdo
```

Đăng nhập: `admin@chodo.local` / `ChangeMe123!`
