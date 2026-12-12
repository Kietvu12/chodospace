'use strict';

const jwt = require('jsonwebtoken');
const config = require('../config');
const { query } = require('../db');
const { AppError } = require('../utils/errors');

function signToken(user) {
  return jwt.sign(
    { sub: user.id, role: user.role, email: user.email },
    config.jwtSecret,
    { expiresIn: config.jwtExpiresIn }
  );
}

async function requireAuth(req, _res, next) {
  try {
    const header = req.headers.authorization || '';
    const match = header.match(/^Bearer\s+(.+)$/i);
    if (!match) throw new AppError(401, 'Missing bearer token');

    let payload;
    try {
      payload = jwt.verify(match[1], config.jwtSecret);
    } catch {
      throw new AppError(401, 'Invalid or expired token');
    }

    const users = await query(
      `SELECT id, email, phone, full_name, role, is_active, created_at
       FROM users WHERE id = :id LIMIT 1`,
      { id: payload.sub }
    );
    const user = users[0];
    if (!user || !user.is_active) throw new AppError(401, 'Account inactive or not found');

    req.user = user;
    next();
  } catch (err) {
    next(err);
  }
}

function requireRoles(...roles) {
  return (req, _res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return next(new AppError(403, 'Insufficient permissions'));
    }
    next();
  };
}

function publicUser(user) {
  return {
    id: user.id,
    email: user.email,
    phone: user.phone,
    full_name: user.full_name,
    role: user.role,
    created_at: user.created_at,
  };
}

module.exports = { signToken, requireAuth, requireRoles, publicUser };
