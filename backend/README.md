# chōdo Loyalty API

Node.js + Express + MySQL backend cho hệ thống tích điểm.

## Setup

```bash
# từ repo root — import DB nếu chưa
mysql -u ... -p < db/schema.sql
mysql -u ... -p < db/seed.sql

cd backend
cp .env.example .env   # chỉnh DB_* / JWT_SECRET
npm install
npm run dev
```

Production (server này): `https://chodo.space/api/`  
Admin UI: `https://chodo.space/admin-chodo/`  
(`api.chodo.space` chưa có DNS tại ZoneDNS — khi trỏ A về server có thể thêm vhost riêng.)

Local health: `GET http://127.0.0.1:3040/health`  
Public health: `GET https://chodo.space/api/health`

Service: `sudo systemctl status chodo-loyalty-api`

Seed admin: `admin@chodo.local` / `ChangeMe123!`

## Auth

Tất cả route (trừ register/login/health) dùng header:

`Authorization: Bearer <token>`

| Method | Path | Role | Mô tả |
| --- | --- | --- | --- |
| POST | `/api/auth/register` | public | Đăng ký khách + tạo QR |
| POST | `/api/auth/login` | public | Đăng nhập mọi role |
| GET | `/api/auth/me` | any | Profile hiện tại |

### Register body
```json
{ "email": "a@b.com", "password": "secret1", "full_name": "An", "phone": "090..." }
```

## Customer

| Method | Path | Mô tả |
| --- | --- | --- |
| GET | `/api/me/loyalty` | QR, stamps, ví ưu đãi, 20 lần quét gần nhất |
| GET | `/api/me/rewards?status=available` | Lọc ví (`available`/`redeemed`/`cancelled`) |

## Staff / Admin

| Method | Path | Mô tả |
| --- | --- | --- |
| GET | `/api/staff/lookup/:qrToken` | Xem khách + stamps + ưu đãi available |
| POST | `/api/staff/scan` | Quét QR → +1 stamp; nếu đạt mốc trả `unlocked_reward` + `available_rewards` |
| POST | `/api/staff/rewards/:id/redeem` | Đổi 1 ưu đãi trong ví |

### Scan body
```json
{ "qr_token": "uuid-from-customer-qr" }
```

Response khi đạt mốc có `just_reached_reward: true` và danh sách `available_rewards` (khách có thể dùng ngay hoặc giữ lại).

Cooldown mặc định 15s giữa 2 lần quét cùng 1 QR (`SCAN_COOLDOWN_SECONDS`).

## Admin

| Method | Path | Mô tả |
| --- | --- | --- |
| GET | `/api/admin/users?role=staff` | Liệt kê user |
| POST | `/api/admin/users` | Tạo `staff` hoặc `admin` |
| PATCH | `/api/admin/users/:id` | `is_active` / `full_name` / `password` |
| GET | `/api/admin/stamp-events?limit=50` | Nhật ký quét |
| GET | `/api/admin/reward-types` | Catalog ưu đãi |
| POST | `/api/admin/reward-types` | Tạo ưu đãi mới |
| PATCH | `/api/admin/reward-types/:id` | Sửa tên / mốc điểm / hạn / active |
| GET | `/api/admin/customers?q=` | Danh sách khách + stamp/QR |
| GET | `/api/admin/customer-rewards?status=` | Ví ưu đãi khách |
| GET | `/api/admin/redemptions` | Lịch sử đổi thưởng |
| GET | `/api/admin/settings` | `cycle_length` hiện tại |
| PATCH | `/api/admin/settings` | Đổi độ dài chu kỳ stamp |

### Create staff body
```json
{ "email": "nv@chodo.local", "password": "secret1", "full_name": "Nhân viên A", "role": "staff" }
```

### Reward type body
```json
{
  "code": "DISCOUNT_10",
  "name": "Giảm 10% bill",
  "description": "...",
  "unlock_at_stamps": 5,
  "expires_in_days": 30,
  "is_active": true
}
```
`expires_in_days: null` = không hết hạn. Mỗi mốc stamp chỉ có **1** ưu đãi đang active.

### Settings body
```json
{ "cycle_length": 10 }
```

## Luật stamp

- Mỗi scan = +1
- Đạt `unlock_at_stamps` của một reward type active → mở ưu đãi vào ví (`expires_at` = lúc mở + `expires_in_days`)
- Đạt `cycle_length` → reset stamp về 0 (mặc định 10; admin đổi được)
- Redeem không reset stamp
- Ưu đãi quá `expires_at` tự chuyển `expired`
