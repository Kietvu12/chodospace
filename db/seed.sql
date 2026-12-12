-- chōdo loyalty — seed data
-- Default admin password: ChangeMe123!  (bcrypt) — đổi ngay khi đưa lên môi trường thật.

USE chodo_loyalty;

INSERT INTO loyalty_settings (setting_key, setting_value)
VALUES ('cycle_length', '10')
ON DUPLICATE KEY UPDATE setting_key = setting_key;

INSERT INTO reward_types (id, code, name, description, unlock_at_stamps, expires_in_days, is_active)
VALUES
  (1, 'DISCOUNT_10', 'Giảm 10% bill', 'Ưu đãi giảm 10% trên tổng hóa đơn khi tích đủ 5 lần.', 5, 30, 1),
  (2, 'FREE_DRINK', '1 free drink', 'Một đồ uống miễn phí khi tích đủ 10 lần trong chu kỳ.', 10, 30, 1)
ON DUPLICATE KEY UPDATE
  name = VALUES(name),
  description = VALUES(description),
  unlock_at_stamps = VALUES(unlock_at_stamps),
  expires_in_days = VALUES(expires_in_days),
  is_active = VALUES(is_active);

INSERT INTO users (email, phone, password_hash, full_name, role, is_active)
VALUES (
  'admin@chodo.local',
  NULL,
  '$2b$10$0973q4huW9DBnuxn3.3ZReFINoRL5HWPL7lOqRTPdMtuyNdHeZp4G',
  'Chōdo Admin',
  'admin',
  1
)
ON DUPLICATE KEY UPDATE
  password_hash = VALUES(password_hash),
  full_name = VALUES(full_name),
  role = VALUES(role),
  is_active = VALUES(is_active);
