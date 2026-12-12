-- Make reward catalog admin-configurable: unlock stamps, expiry days, cycle length.
USE chodo_loyalty;

-- Settings (cycle length, etc.)
CREATE TABLE IF NOT EXISTS loyalty_settings (
  setting_key VARCHAR(64) NOT NULL,
  setting_value VARCHAR(255) NOT NULL,
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (setting_key)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO loyalty_settings (setting_key, setting_value)
VALUES ('cycle_length', '10')
ON DUPLICATE KEY UPDATE setting_key = setting_key;

-- Relax stamp check on accounts (cycle length is app-configured)
ALTER TABLE loyalty_accounts
  DROP CHECK chk_loyalty_stamps;

ALTER TABLE loyalty_accounts
  ADD CONSTRAINT chk_loyalty_stamps CHECK (current_stamps <= 255);

-- Reward types: flexible unlock + expiry policy
ALTER TABLE reward_types
  DROP CHECK chk_reward_unlock;

ALTER TABLE reward_types
  ADD COLUMN expires_in_days INT UNSIGNED NULL AFTER unlock_at_stamps;

-- Wallet rows carry concrete expiry timestamp
ALTER TABLE customer_rewards
  ADD COLUMN expires_at DATETIME(3) NULL AFTER unlocked_at;

-- Expand status enum with expired
ALTER TABLE customer_rewards
  MODIFY COLUMN status ENUM('available', 'redeemed', 'cancelled', 'expired')
    NOT NULL DEFAULT 'available';

UPDATE reward_types
SET expires_in_days = 30
WHERE code IN ('DISCOUNT_10', 'FREE_DRINK') AND expires_in_days IS NULL;
