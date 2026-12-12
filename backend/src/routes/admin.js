'use strict';

const express = require('express');
const bcrypt = require('bcryptjs');
const { query } = require('../db');
const { AppError, assert } = require('../utils/errors');
const { requireAuth, requireRoles, publicUser } = require('../middleware/auth');
const {
  listRewardTypes,
  createRewardType,
  updateRewardType,
  getLoyaltySettings,
  updateLoyaltySettings,
} = require('../services/loyalty');

const router = express.Router();

router.use(requireAuth, requireRoles('admin'));

router.get('/users', async (req, res, next) => {
  try {
    const role = req.query.role;
    const params = {};
    let roleSql = '';
    if (role) {
      assert(['customer', 'staff', 'admin'].includes(role), 400, 'Invalid role');
      roleSql = 'WHERE role = :role';
      params.role = role;
    }
    const users = await query(
      `SELECT id, email, phone, full_name, role, is_active, created_at
       FROM users
       ${roleSql}
       ORDER BY created_at DESC
       LIMIT 200`,
      params
    );
    res.json({
      users: users.map((u) => ({ ...publicUser(u), is_active: Boolean(u.is_active) })),
    });
  } catch (err) {
    next(err);
  }
});

router.post('/users', async (req, res, next) => {
  try {
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = req.body.password;
    const fullName = String(req.body.full_name || '').trim();
    const phone = req.body.phone ? String(req.body.phone).trim() : null;
    const role = req.body.role;

    assert(email, 400, 'email is required');
    assert(password && String(password).length >= 6, 400, 'password must be at least 6 characters');
    assert(fullName, 400, 'full_name is required');
    assert(['staff', 'admin'].includes(role), 400, 'role must be staff or admin');

    const existing = await query(`SELECT id FROM users WHERE email = :email LIMIT 1`, { email });
    assert(existing.length === 0, 409, 'Email already registered');

    const passwordHash = await bcrypt.hash(String(password), 10);
    const result = await query(
      `INSERT INTO users (email, phone, password_hash, full_name, role, is_active)
       VALUES (:email, :phone, :passwordHash, :fullName, :role, 1)`,
      { email, phone, passwordHash, fullName, role }
    );

    // mysql2 execute returns ResultSetHeader for INSERT when using pool.execute via query helper
    const insertId = result.insertId;
    const users = await query(
      `SELECT id, email, phone, full_name, role, is_active, created_at FROM users WHERE id = :id`,
      { id: insertId }
    );
    res.status(201).json({
      user: { ...publicUser(users[0]), is_active: Boolean(users[0].is_active) },
    });
  } catch (err) {
    next(err);
  }
});

router.patch('/users/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    assert(Number.isFinite(id), 400, 'Invalid user id');

    const users = await query(
      `SELECT id, email, phone, full_name, role, is_active, created_at FROM users WHERE id = :id`,
      { id }
    );
    assert(users[0], 404, 'User not found');

    const updates = [];
    const params = { id };

    if (typeof req.body.is_active === 'boolean' || req.body.is_active === 0 || req.body.is_active === 1) {
      updates.push('is_active = :isActive');
      params.isActive = req.body.is_active ? 1 : 0;
    }
    if (req.body.full_name) {
      updates.push('full_name = :fullName');
      params.fullName = String(req.body.full_name).trim();
    }
    if (req.body.password) {
      assert(String(req.body.password).length >= 6, 400, 'password must be at least 6 characters');
      updates.push('password_hash = :passwordHash');
      params.passwordHash = await bcrypt.hash(String(req.body.password), 10);
    }

    assert(updates.length > 0, 400, 'No fields to update');

    await query(`UPDATE users SET ${updates.join(', ')} WHERE id = :id`, params);
    const refreshed = await query(
      `SELECT id, email, phone, full_name, role, is_active, created_at FROM users WHERE id = :id`,
      { id }
    );
    res.json({ user: { ...publicUser(refreshed[0]), is_active: refreshed[0].is_active } });
  } catch (err) {
    next(err);
  }
});

router.get('/stamp-events', async (req, res, next) => {
  try {
    const limit = Math.min(Number(req.query.limit) || 50, 200);
    const events = await query(
      `SELECT se.id, se.stamps_before, se.stamps_after, se.cycle_reset, se.created_at,
              la.qr_token, cu.full_name AS customer_name, cu.email AS customer_email,
              st.full_name AS staff_name, st.email AS staff_email
       FROM stamp_events se
       JOIN loyalty_accounts la ON la.id = se.loyalty_account_id
       JOIN users cu ON cu.id = la.user_id
       JOIN users st ON st.id = se.staff_user_id
       ORDER BY se.created_at DESC
       LIMIT ${limit}`
    );
    res.json({ events });
  } catch (err) {
    next(err);
  }
});

router.get('/reward-types', async (_req, res, next) => {
  try {
    const reward_types = await listRewardTypes({ includeInactive: true });
    res.json({ reward_types });
  } catch (err) {
    next(err);
  }
});

router.post('/reward-types', async (req, res, next) => {
  try {
    const reward_type = await createRewardType(req.body || {});
    res.status(201).json({ reward_type });
  } catch (err) {
    next(err);
  }
});

router.patch('/reward-types/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    assert(Number.isFinite(id), 400, 'Invalid reward type id');
    const reward_type = await updateRewardType(id, req.body || {});
    res.json({ reward_type });
  } catch (err) {
    next(err);
  }
});

router.get('/settings', async (_req, res, next) => {
  try {
    const settings = await getLoyaltySettings();
    res.json({ settings });
  } catch (err) {
    next(err);
  }
});

router.patch('/settings', async (req, res, next) => {
  try {
    const settings = await updateLoyaltySettings(req.body || {});
    res.json({ settings });
  } catch (err) {
    next(err);
  }
});

router.get('/customers', async (req, res, next) => {
  try {
    const q = String(req.query.q || '').trim();
    const params = {};
    let searchSql = '';
    if (q) {
      searchSql = `AND (u.full_name LIKE :q OR u.email LIKE :q OR u.phone LIKE :q OR la.qr_token LIKE :q)`;
      params.q = `%${q}%`;
    }
    const customers = await query(
      `SELECT u.id, u.email, u.phone, u.full_name, u.is_active, u.created_at,
              la.id AS loyalty_account_id, la.qr_token, la.current_stamps, la.lifetime_stamps,
              (SELECT COUNT(*) FROM customer_rewards cr
               WHERE cr.loyalty_account_id = la.id AND cr.status = 'available') AS available_rewards,
              (SELECT COUNT(*) FROM customer_rewards cr
               WHERE cr.loyalty_account_id = la.id AND cr.status = 'redeemed') AS redeemed_rewards
       FROM users u
       JOIN loyalty_accounts la ON la.user_id = u.id
       WHERE u.role = 'customer'
       ${searchSql}
       ORDER BY u.created_at DESC
       LIMIT 300`,
      params
    );
    res.json({
      customers: customers.map((c) => ({
        id: c.id,
        email: c.email,
        phone: c.phone,
        full_name: c.full_name,
        is_active: Boolean(c.is_active),
        created_at: c.created_at,
        loyalty_account_id: c.loyalty_account_id,
        qr_token: c.qr_token,
        current_stamps: c.current_stamps,
        lifetime_stamps: c.lifetime_stamps,
        available_rewards: Number(c.available_rewards),
        redeemed_rewards: Number(c.redeemed_rewards),
      })),
    });
  } catch (err) {
    next(err);
  }
});

router.get('/customer-rewards', async (req, res, next) => {
  try {
    // Mark expired before listing
    await query(
      `UPDATE customer_rewards
       SET status = 'expired'
       WHERE status = 'available'
         AND expires_at IS NOT NULL
         AND expires_at < CURRENT_TIMESTAMP(3)`
    );

    const status = req.query.status || null;
    const params = {};
    let statusSql = '';
    if (status) {
      assert(
        ['available', 'redeemed', 'cancelled', 'expired'].includes(status),
        400,
        'Invalid status'
      );
      statusSql = 'AND cr.status = :status';
      params.status = status;
    }

    const limit = Math.min(Number(req.query.limit) || 200, 500);
    const rewards = await query(
      `SELECT cr.id, cr.status, cr.unlocked_at, cr.expires_at, cr.redeemed_at,
              rt.code, rt.name, rt.unlock_at_stamps, rt.expires_in_days,
              la.qr_token, u.id AS customer_id, u.full_name AS customer_name, u.email AS customer_email,
              st.full_name AS redeemed_by_name, st.email AS redeemed_by_email
       FROM customer_rewards cr
       JOIN reward_types rt ON rt.id = cr.reward_type_id
       JOIN loyalty_accounts la ON la.id = cr.loyalty_account_id
       JOIN users u ON u.id = la.user_id
       LEFT JOIN users st ON st.id = cr.redeemed_by_staff_id
       WHERE 1=1
       ${statusSql}
       ORDER BY cr.unlocked_at DESC
       LIMIT ${limit}`,
      params
    );
    res.json({ rewards });
  } catch (err) {
    next(err);
  }
});

router.get('/redemptions', async (req, res, next) => {
  try {
    const limit = Math.min(Number(req.query.limit) || 200, 500);
    const redemptions = await query(
      `SELECT cr.id, cr.unlocked_at, cr.expires_at, cr.redeemed_at,
              rt.code, rt.name,
              la.qr_token,
              cu.id AS customer_id, cu.full_name AS customer_name, cu.email AS customer_email,
              st.id AS staff_id, st.full_name AS staff_name, st.email AS staff_email
       FROM customer_rewards cr
       JOIN reward_types rt ON rt.id = cr.reward_type_id
       JOIN loyalty_accounts la ON la.id = cr.loyalty_account_id
       JOIN users cu ON cu.id = la.user_id
       LEFT JOIN users st ON st.id = cr.redeemed_by_staff_id
       WHERE cr.status = 'redeemed'
       ORDER BY cr.redeemed_at DESC
       LIMIT ${limit}`
    );
    res.json({ redemptions });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
