# chōdo loyalty — MySQL

Schema tích điểm cho quán chōdo. Mỗi lần nhân viên quét QR khách = +1 stamp.

## Luật nghiệp vụ

- Mỗi scan = +1 stamp.
- Catalog ưu đãi (`reward_types`) do **admin cấu hình**: tên, mốc `unlock_at_stamps`, `expires_in_days`.
- Khi đạt mốc → tạo bản ghi ví với `expires_at` (hoặc null nếu không hết hạn).
- Đạt `loyalty_settings.cycle_length` (mặc định 10) → reset stamp về 0.
- Đổi ưu đãi **không** reset stamp.
- Quá hạn → `status = expired`.

Seed mặc định: mốc 5 = giảm 10% (30 ngày), mốc 10 = free drink (30 ngày).

## Bảng

| Bảng | Mục đích |
| --- | --- |
| `users` | Đăng nhập/đăng ký; `role` = `customer` \| `staff` \| `admin` |
| `loyalty_accounts` | 1 khách ↔ 1 QR (`qr_token`) + `current_stamps` |
| `loyalty_settings` | Cấu hình (`cycle_length`, …) |
| `reward_types` | Catalog ưu đãi (admin custom) |
| `stamp_events` | Nhật ký mỗi lần quét |
| `customer_rewards` | Ví ưu đãi (`available` / `redeemed` / `cancelled` / `expired`) + `expires_at` |

## Import

Cần MySQL 8+ (CHECK constraints).

```bash
mysql -u root -p < db/schema.sql
mysql -u root -p < db/seed.sql
```

DB đã có sẵn thì chạy migration:

```bash
mysql -u root -p < db/migrate_001_reward_config.sql
mysql -u root -p < db/seed.sql
```

`schema.sql` tạo database `chodo_loyalty` và drop/recreate các bảng loyalty (dữ liệu cũ trong các bảng này sẽ mất).

## Seed mặc định

- Reward types: `DISCOUNT_10` (mốc 5), `FREE_DRINK` (mốc 10)
- Admin: `admin@chodo.local` / mật khẩu `ChangeMe123!`

Đổi mật khẩu admin trước khi dùng thật.

## Kiểm tra nhanh

```sql
USE chodo_loyalty;
SHOW TABLES;
SELECT id, code, unlock_at_stamps FROM reward_types;
SELECT id, email, role FROM users;
```
