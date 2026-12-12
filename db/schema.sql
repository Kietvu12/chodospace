-- chōdo loyalty — MySQL 8 schema
-- Stamp card: +1 per staff scan; 5 = 10% off; 10 = free drink then reset to 0.

CREATE DATABASE IF NOT EXISTS chodo_loyalty
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE chodo_loyalty;

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

DROP TABLE IF EXISTS customer_rewards;
DROP TABLE IF EXISTS stamp_events;
DROP TABLE IF EXISTS reward_types;
DROP TABLE IF EXISTS loyalty_accounts;
DROP TABLE IF EXISTS loyalty_settings;
DROP TABLE IF EXISTS users;

SET FOREIGN_KEY_CHECKS = 1;

CREATE TABLE users (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  email VARCHAR(191) NOT NULL,
  phone VARCHAR(20) NULL,
  password_hash VARCHAR(255) NOT NULL,
  full_name VARCHAR(120) NOT NULL,
  role ENUM('customer', 'staff', 'admin') NOT NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  UNIQUE KEY uq_users_email (email),
  UNIQUE KEY uq_users_phone (phone),
  KEY idx_users_role (role)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE loyalty_accounts (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id BIGINT UNSIGNED NOT NULL,
  qr_token CHAR(36) NOT NULL,
  current_stamps TINYINT UNSIGNED NOT NULL DEFAULT 0,
  lifetime_stamps INT UNSIGNED NOT NULL DEFAULT 0,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  UNIQUE KEY uq_loyalty_user (user_id),
  UNIQUE KEY uq_loyalty_qr_token (qr_token),
  CONSTRAINT chk_loyalty_stamps CHECK (current_stamps <= 255),
  CONSTRAINT fk_loyalty_user
    FOREIGN KEY (user_id) REFERENCES users (id)
    ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE loyalty_settings (
  setting_key VARCHAR(64) NOT NULL,
  setting_value VARCHAR(255) NOT NULL,
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (setting_key)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE reward_types (
  id TINYINT UNSIGNED NOT NULL AUTO_INCREMENT,
  code VARCHAR(32) NOT NULL,
  name VARCHAR(120) NOT NULL,
  description VARCHAR(255) NOT NULL DEFAULT '',
  unlock_at_stamps TINYINT UNSIGNED NOT NULL,
  expires_in_days INT UNSIGNED NULL COMMENT 'NULL = never expires; counted from unlocked_at',
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  UNIQUE KEY uq_reward_types_code (code),
  CONSTRAINT chk_reward_unlock CHECK (unlock_at_stamps >= 1 AND unlock_at_stamps <= 255)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE stamp_events (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  loyalty_account_id BIGINT UNSIGNED NOT NULL,
  staff_user_id BIGINT UNSIGNED NOT NULL,
  stamps_before TINYINT UNSIGNED NOT NULL,
  stamps_after TINYINT UNSIGNED NOT NULL,
  cycle_reset TINYINT(1) NOT NULL DEFAULT 0,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  KEY idx_stamp_account_created (loyalty_account_id, created_at),
  KEY idx_stamp_staff_created (staff_user_id, created_at),
  CONSTRAINT fk_stamp_loyalty
    FOREIGN KEY (loyalty_account_id) REFERENCES loyalty_accounts (id)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_stamp_staff
    FOREIGN KEY (staff_user_id) REFERENCES users (id)
    ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE customer_rewards (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  loyalty_account_id BIGINT UNSIGNED NOT NULL,
  reward_type_id TINYINT UNSIGNED NOT NULL,
  stamp_event_id BIGINT UNSIGNED NOT NULL,
  status ENUM('available', 'redeemed', 'cancelled', 'expired') NOT NULL DEFAULT 'available',
  unlocked_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  expires_at DATETIME(3) NULL,
  redeemed_at DATETIME(3) NULL,
  redeemed_by_staff_id BIGINT UNSIGNED NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_customer_rewards_stamp_event (stamp_event_id),
  KEY idx_customer_rewards_account_status (loyalty_account_id, status),
  CONSTRAINT fk_customer_rewards_loyalty
    FOREIGN KEY (loyalty_account_id) REFERENCES loyalty_accounts (id)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_customer_rewards_type
    FOREIGN KEY (reward_type_id) REFERENCES reward_types (id)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_customer_rewards_stamp_event
    FOREIGN KEY (stamp_event_id) REFERENCES stamp_events (id)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_customer_rewards_staff
    FOREIGN KEY (redeemed_by_staff_id) REFERENCES users (id)
    ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
