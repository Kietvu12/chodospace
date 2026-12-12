'use strict';

const { v4: uuidv4 } = require('uuid');
const config = require('../config');
const { query, withTransaction } = require('../db');
const { AppError, assert } = require('../utils/errors');

async function getSetting(key, conn) {
  const sql = `SELECT setting_value FROM loyalty_settings WHERE setting_key = :key LIMIT 1`;
  if (conn) {
    const [rows] = await conn.execute(sql, { key });
    return rows[0] ? rows[0].setting_value : null;
  }
  const rows = await query(sql, { key });
  return rows[0] ? rows[0].setting_value : null;
}

async function getCycleLength(conn) {
  const raw = await getSetting('cycle_length', conn);
  const n = Number(raw);
  return Number.isFinite(n) && n >= 1 ? n : 10;
}

async function getRewardTypeMap(conn) {
  const sql = `SELECT id, code, name, description, unlock_at_stamps, expires_in_days
               FROM reward_types WHERE is_active = 1`;
  let rows;
  if (conn) {
    [rows] = await conn.execute(sql);
  } else {
    rows = await query(sql);
  }
  const byStamps = new Map();
  const byCode = new Map();
  for (const row of rows) {
    byStamps.set(Number(row.unlock_at_stamps), row);
    byCode.set(row.code, row);
  }
  return { byStamps, byCode, all: rows };
}

async function expireStaleRewards(loyaltyAccountId, conn) {
  const sql = `UPDATE customer_rewards
               SET status = 'expired'
               WHERE loyalty_account_id = :id
                 AND status = 'available'
                 AND expires_at IS NOT NULL
                 AND expires_at < CURRENT_TIMESTAMP(3)`;
  if (conn) {
    await conn.execute(sql, { id: loyaltyAccountId });
  } else {
    await query(sql, { id: loyaltyAccountId });
  }
}

function computeExpiresAt(expiresInDays) {
  if (expiresInDays == null) return null;
  const days = Number(expiresInDays);
  if (!Number.isFinite(days) || days <= 0) return null;
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + days);
  return d;
}

async function getLoyaltyByUserId(userId) {
  const rows = await query(
    `SELECT id, user_id, qr_token, current_stamps, lifetime_stamps, created_at, updated_at
     FROM loyalty_accounts WHERE user_id = :userId LIMIT 1`,
    { userId }
  );
  return rows[0] || null;
}

async function getLoyaltyByQrToken(qrToken, conn) {
  const sql = `SELECT la.id, la.user_id, la.qr_token, la.current_stamps, la.lifetime_stamps,
                      u.full_name, u.email, u.phone, u.is_active
               FROM loyalty_accounts la
               JOIN users u ON u.id = la.user_id
               WHERE la.qr_token = :qrToken
               LIMIT 1 FOR UPDATE`;
  if (conn) {
    const [rows] = await conn.execute(sql, { qrToken });
    return rows[0] || null;
  }
  const rows = await query(
    `SELECT la.id, la.user_id, la.qr_token, la.current_stamps, la.lifetime_stamps,
            u.full_name, u.email, u.phone, u.is_active
     FROM loyalty_accounts la
     JOIN users u ON u.id = la.user_id
     WHERE la.qr_token = :qrToken
     LIMIT 1`,
    { qrToken }
  );
  return rows[0] || null;
}

async function listRewards(loyaltyAccountId, status) {
  await expireStaleRewards(loyaltyAccountId);
  const params = { loyaltyAccountId };
  let statusSql = '';
  if (status) {
    statusSql = 'AND cr.status = :status';
    params.status = status;
  }
  return query(
    `SELECT cr.id, cr.status, cr.unlocked_at, cr.expires_at, cr.redeemed_at,
            rt.code, rt.name, rt.description, rt.unlock_at_stamps, rt.expires_in_days
     FROM customer_rewards cr
     JOIN reward_types rt ON rt.id = cr.reward_type_id
     WHERE cr.loyalty_account_id = :loyaltyAccountId
     ${statusSql}
     ORDER BY cr.unlocked_at DESC`,
    params
  );
}

async function createLoyaltyAccount(conn, userId) {
  const qrToken = uuidv4();
  const [result] = await conn.execute(
    `INSERT INTO loyalty_accounts (user_id, qr_token, current_stamps, lifetime_stamps)
     VALUES (:userId, :qrToken, 0, 0)`,
    { userId, qrToken }
  );
  return { id: result.insertId, qr_token: qrToken };
}

async function listAvailableRewards(conn, loyaltyAccountId) {
  await expireStaleRewards(loyaltyAccountId, conn);
  const [available] = await conn.execute(
    `SELECT cr.id, cr.status, cr.unlocked_at, cr.expires_at, cr.redeemed_at,
            rt.code, rt.name, rt.description, rt.unlock_at_stamps, rt.expires_in_days
     FROM customer_rewards cr
     JOIN reward_types rt ON rt.id = cr.reward_type_id
     WHERE cr.loyalty_account_id = :id AND cr.status = 'available'
     ORDER BY cr.unlocked_at ASC`,
    { id: loyaltyAccountId }
  );
  return available;
}

async function scanQr({ qrToken, staffUserId }) {
  assert(qrToken && String(qrToken).trim(), 400, 'qr_token is required');

  return withTransaction(async (conn) => {
    const account = await getLoyaltyByQrToken(String(qrToken).trim(), conn);
    assert(account, 404, 'Loyalty QR not found');
    assert(account.is_active, 403, 'Customer account is inactive');

    if (config.scanCooldownSeconds > 0) {
      const [recent] = await conn.execute(
        `SELECT id, created_at FROM stamp_events
         WHERE loyalty_account_id = :id
         ORDER BY created_at DESC LIMIT 1`,
        { id: account.id }
      );
      if (recent[0]) {
        const last = new Date(recent[0].created_at).getTime();
        const elapsed = (Date.now() - last) / 1000;
        if (elapsed < config.scanCooldownSeconds) {
          throw new AppError(429, 'Scan too soon; wait before scanning again', {
            retry_after_seconds: Math.ceil(config.scanCooldownSeconds - elapsed),
          });
        }
      }
    }

    const cycleLength = await getCycleLength(conn);
    const stampsBefore = Number(account.current_stamps);
    let stampsAfter = stampsBefore + 1;
    let cycleReset = 0;
    let unlockedReward = null;

    if (stampsAfter > cycleLength) {
      throw new AppError(409, 'Invalid stamp state; contact admin', {
        cycle_length: cycleLength,
        current_stamps: stampsBefore,
      });
    }

    const { byStamps } = await getRewardTypeMap(conn);

    if (stampsAfter === cycleLength) {
      cycleReset = 1;
    }

    const [eventResult] = await conn.execute(
      `INSERT INTO stamp_events
         (loyalty_account_id, staff_user_id, stamps_before, stamps_after, cycle_reset)
       VALUES
         (:loyaltyAccountId, :staffUserId, :stampsBefore, :stampsAfter, :cycleReset)`,
      {
        loyaltyAccountId: account.id,
        staffUserId,
        stampsBefore,
        stampsAfter,
        cycleReset,
      }
    );
    const stampEventId = eventResult.insertId;

    const rewardType = byStamps.get(stampsAfter);
    if (rewardType) {
      const expiresAt = computeExpiresAt(rewardType.expires_in_days);
      const [rewardResult] = await conn.execute(
        `INSERT INTO customer_rewards
           (loyalty_account_id, reward_type_id, stamp_event_id, status, expires_at)
         VALUES
           (:loyaltyAccountId, :rewardTypeId, :stampEventId, 'available', :expiresAt)`,
        {
          loyaltyAccountId: account.id,
          rewardTypeId: rewardType.id,
          stampEventId,
          expiresAt,
        }
      );
      unlockedReward = {
        id: rewardResult.insertId,
        code: rewardType.code,
        name: rewardType.name,
        description: rewardType.description,
        unlock_at_stamps: rewardType.unlock_at_stamps,
        expires_in_days: rewardType.expires_in_days,
        expires_at: expiresAt,
        status: 'available',
      };
    }

    const storedStamps = cycleReset ? 0 : stampsAfter;
    await conn.execute(
      `UPDATE loyalty_accounts
       SET current_stamps = :currentStamps,
           lifetime_stamps = lifetime_stamps + 1
       WHERE id = :id`,
      { currentStamps: storedStamps, id: account.id }
    );

    const available = await listAvailableRewards(conn, account.id);

    return {
      customer: {
        user_id: account.user_id,
        full_name: account.full_name,
        email: account.email,
        phone: account.phone,
      },
      stamp_event: {
        id: stampEventId,
        stamps_before: stampsBefore,
        stamps_after: stampsAfter,
        cycle_reset: Boolean(cycleReset),
      },
      cycle_length: cycleLength,
      current_stamps: storedStamps,
      unlocked_reward: unlockedReward,
      available_rewards: available,
      just_reached_reward: Boolean(unlockedReward),
    };
  });
}

async function redeemReward({ rewardId, staffUserId, qrToken }) {
  assert(rewardId, 400, 'reward id is required');

  return withTransaction(async (conn) => {
    const [rewards] = await conn.execute(
      `SELECT cr.id, cr.loyalty_account_id, cr.status, cr.unlocked_at, cr.expires_at,
              rt.code, rt.name, rt.description,
              la.qr_token, u.full_name, u.email
       FROM customer_rewards cr
       JOIN reward_types rt ON rt.id = cr.reward_type_id
       JOIN loyalty_accounts la ON la.id = cr.loyalty_account_id
       JOIN users u ON u.id = la.user_id
       WHERE cr.id = :id
       LIMIT 1 FOR UPDATE`,
      { id: rewardId }
    );
    const reward = rewards[0];
    assert(reward, 404, 'Reward not found');
    if (qrToken && reward.qr_token !== qrToken) {
      throw new AppError(400, 'Reward does not belong to this QR');
    }

    if (
      reward.status === 'available' &&
      reward.expires_at &&
      new Date(reward.expires_at).getTime() < Date.now()
    ) {
      await conn.execute(
        `UPDATE customer_rewards SET status = 'expired' WHERE id = :id`,
        { id: rewardId }
      );
      throw new AppError(409, 'Reward has expired');
    }

    assert(reward.status === 'available', 409, 'Reward is not available', {
      status: reward.status,
    });

    await conn.execute(
      `UPDATE customer_rewards
       SET status = 'redeemed',
           redeemed_at = CURRENT_TIMESTAMP(3),
           redeemed_by_staff_id = :staffUserId
       WHERE id = :id`,
      { id: rewardId, staffUserId }
    );

    return {
      id: reward.id,
      code: reward.code,
      name: reward.name,
      description: reward.description,
      status: 'redeemed',
      expires_at: reward.expires_at,
      customer: {
        full_name: reward.full_name,
        email: reward.email,
        qr_token: reward.qr_token,
      },
    };
  });
}

function normalizeRewardCode(code) {
  return String(code || '')
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_]/g, '_');
}

async function listRewardTypes({ includeInactive = true } = {}) {
  const sql = includeInactive
    ? `SELECT id, code, name, description, unlock_at_stamps, expires_in_days, is_active, created_at, updated_at
       FROM reward_types ORDER BY unlock_at_stamps ASC, id ASC`
    : `SELECT id, code, name, description, unlock_at_stamps, expires_in_days, is_active, created_at, updated_at
       FROM reward_types WHERE is_active = 1 ORDER BY unlock_at_stamps ASC, id ASC`;
  return query(sql);
}

async function createRewardType(input) {
  const code = normalizeRewardCode(input.code);
  const name = String(input.name || '').trim();
  const description = String(input.description || '').trim();
  const unlockAt = Number(input.unlock_at_stamps);
  const expiresInDays =
    input.expires_in_days == null || input.expires_in_days === ''
      ? null
      : Number(input.expires_in_days);
  const isActive = input.is_active === false || input.is_active === 0 ? 0 : 1;

  assert(code, 400, 'code is required');
  assert(name, 400, 'name is required');
  assert(Number.isInteger(unlockAt) && unlockAt >= 1, 400, 'unlock_at_stamps must be an integer >= 1');
  if (expiresInDays != null) {
    assert(Number.isInteger(expiresInDays) && expiresInDays >= 1, 400, 'expires_in_days must be integer >= 1 or null');
  }

  const cycleLength = await getCycleLength();
  assert(unlockAt <= cycleLength, 400, `unlock_at_stamps cannot exceed cycle_length (${cycleLength})`);

  const activeSame = await query(
    `SELECT id FROM reward_types
     WHERE unlock_at_stamps = :unlockAt AND is_active = 1
     LIMIT 1`,
    { unlockAt }
  );
  if (isActive && activeSame.length) {
    throw new AppError(409, 'An active reward already exists at this stamp milestone', {
      unlock_at_stamps: unlockAt,
      existing_id: activeSame[0].id,
    });
  }

  const result = await query(
    `INSERT INTO reward_types (code, name, description, unlock_at_stamps, expires_in_days, is_active)
     VALUES (:code, :name, :description, :unlockAt, :expiresInDays, :isActive)`,
    { code, name, description, unlockAt, expiresInDays, isActive }
  );
  const rows = await query(`SELECT * FROM reward_types WHERE id = :id`, { id: result.insertId });
  return rows[0];
}

async function updateRewardType(id, input) {
  const rows = await query(`SELECT * FROM reward_types WHERE id = :id`, { id });
  assert(rows[0], 404, 'Reward type not found');
  const current = rows[0];

  const code = input.code != null ? normalizeRewardCode(input.code) : current.code;
  const name = input.name != null ? String(input.name).trim() : current.name;
  const description =
    input.description != null ? String(input.description).trim() : current.description;
  const unlockAt =
    input.unlock_at_stamps != null ? Number(input.unlock_at_stamps) : Number(current.unlock_at_stamps);
  let expiresInDays = current.expires_in_days;
  if (Object.prototype.hasOwnProperty.call(input, 'expires_in_days')) {
    expiresInDays =
      input.expires_in_days == null || input.expires_in_days === ''
        ? null
        : Number(input.expires_in_days);
  }
  const isActive =
    input.is_active === undefined
      ? current.is_active
      : input.is_active === false || input.is_active === 0
        ? 0
        : 1;

  assert(code, 400, 'code is required');
  assert(name, 400, 'name is required');
  assert(Number.isInteger(unlockAt) && unlockAt >= 1, 400, 'unlock_at_stamps must be an integer >= 1');
  if (expiresInDays != null) {
    assert(Number.isInteger(expiresInDays) && expiresInDays >= 1, 400, 'expires_in_days must be integer >= 1 or null');
  }

  const cycleLength = await getCycleLength();
  assert(unlockAt <= cycleLength, 400, `unlock_at_stamps cannot exceed cycle_length (${cycleLength})`);

  if (isActive) {
    const conflict = await query(
      `SELECT id FROM reward_types
       WHERE unlock_at_stamps = :unlockAt AND is_active = 1 AND id <> :id
       LIMIT 1`,
      { unlockAt, id }
    );
    if (conflict.length) {
      throw new AppError(409, 'An active reward already exists at this stamp milestone', {
        unlock_at_stamps: unlockAt,
        existing_id: conflict[0].id,
      });
    }
  }

  await query(
    `UPDATE reward_types
     SET code = :code,
         name = :name,
         description = :description,
         unlock_at_stamps = :unlockAt,
         expires_in_days = :expiresInDays,
         is_active = :isActive
     WHERE id = :id`,
    { id, code, name, description, unlockAt, expiresInDays, isActive }
  );
  const updated = await query(`SELECT * FROM reward_types WHERE id = :id`, { id });
  return updated[0];
}

async function getLoyaltySettings() {
  const rows = await query(`SELECT setting_key, setting_value, updated_at FROM loyalty_settings`);
  const settings = {};
  for (const row of rows) settings[row.setting_key] = row.setting_value;
  return {
    cycle_length: Number(settings.cycle_length || 10),
    raw: settings,
  };
}

async function updateLoyaltySettings(input) {
  if (input.cycle_length != null) {
    const cycleLength = Number(input.cycle_length);
    assert(Number.isInteger(cycleLength) && cycleLength >= 1 && cycleLength <= 255, 400, 'cycle_length must be 1..255');

    const over = await query(
      `SELECT id, code, unlock_at_stamps FROM reward_types
       WHERE is_active = 1 AND unlock_at_stamps > :cycleLength`,
      { cycleLength }
    );
    if (over.length) {
      throw new AppError(409, 'Active rewards exceed the new cycle_length; update them first', {
        rewards: over,
      });
    }

    await query(
      `INSERT INTO loyalty_settings (setting_key, setting_value)
       VALUES ('cycle_length', :value)
       ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)`,
      { value: String(cycleLength) }
    );
  }
  return getLoyaltySettings();
}

module.exports = {
  getLoyaltyByUserId,
  getLoyaltyByQrToken,
  listRewards,
  createLoyaltyAccount,
  scanQr,
  redeemReward,
  getRewardTypeMap,
  getCycleLength,
  listRewardTypes,
  createRewardType,
  updateRewardType,
  getLoyaltySettings,
  updateLoyaltySettings,
};
