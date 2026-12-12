'use strict';

const express = require('express');
const bcrypt = require('bcryptjs');
const { withTransaction, query } = require('../db');
const { assert } = require('../utils/errors');
const { signToken, requireAuth, publicUser } = require('../middleware/auth');
const { createLoyaltyAccount } = require('../services/loyalty');

const router = express.Router();

function normalizeEmail(email) {
  return String(email || '').trim().toLowerCase();
}

router.post('/register', async (req, res, next) => {
  try {
    const email = normalizeEmail(req.body.email);
    const password = req.body.password;
    const fullName = String(req.body.full_name || '').trim();
    const phone = req.body.phone ? String(req.body.phone).trim() : null;

    assert(email, 400, 'email is required');
    assert(password && String(password).length >= 6, 400, 'password must be at least 6 characters');
    assert(fullName, 400, 'full_name is required');

    const existing = await query(`SELECT id FROM users WHERE email = :email LIMIT 1`, { email });
    assert(existing.length === 0, 409, 'Email already registered');

    if (phone) {
      const phoneHit = await query(`SELECT id FROM users WHERE phone = :phone LIMIT 1`, { phone });
      assert(phoneHit.length === 0, 409, 'Phone already registered');
    }

    const passwordHash = await bcrypt.hash(String(password), 10);

    const result = await withTransaction(async (conn) => {
      const [userResult] = await conn.execute(
        `INSERT INTO users (email, phone, password_hash, full_name, role, is_active)
         VALUES (:email, :phone, :passwordHash, :fullName, 'customer', 1)`,
        { email, phone, passwordHash, fullName }
      );
      const userId = userResult.insertId;
      const loyalty = await createLoyaltyAccount(conn, userId);
      return { userId, loyalty };
    });

    const users = await query(
      `SELECT id, email, phone, full_name, role, is_active, created_at
       FROM users WHERE id = :id`,
      { id: result.userId }
    );
    const user = users[0];
    const token = signToken(user);

    res.status(201).json({
      token,
      user: publicUser(user),
      loyalty: {
        qr_token: result.loyalty.qr_token,
        current_stamps: 0,
      },
    });
  } catch (err) {
    next(err);
  }
});

router.post('/login', async (req, res, next) => {
  try {
    const email = normalizeEmail(req.body.email);
    const password = req.body.password;
    assert(email && password, 400, 'email and password are required');

    const users = await query(
      `SELECT id, email, phone, full_name, role, is_active, created_at, password_hash
       FROM users WHERE email = :email LIMIT 1`,
      { email }
    );
    const user = users[0];
    assert(user, 401, 'Invalid email or password');
    assert(user.is_active, 403, 'Account is inactive');

    const ok = await bcrypt.compare(String(password), user.password_hash);
    assert(ok, 401, 'Invalid email or password');

    const token = signToken(user);
    const body = { token, user: publicUser(user) };

    if (user.role === 'customer') {
      const loyaltyRows = await query(
        `SELECT qr_token, current_stamps FROM loyalty_accounts WHERE user_id = :id LIMIT 1`,
        { id: user.id }
      );
      if (loyaltyRows[0]) {
        body.loyalty = {
          qr_token: loyaltyRows[0].qr_token,
          current_stamps: loyaltyRows[0].current_stamps,
        };
      }
    }

    res.json(body);
  } catch (err) {
    next(err);
  }
});

router.get('/me', requireAuth, async (req, res) => {
  res.json({ user: publicUser(req.user) });
});

module.exports = router;
