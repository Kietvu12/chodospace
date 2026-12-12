'use strict';

const express = require('express');
const { requireAuth, requireRoles } = require('../middleware/auth');
const { AppError } = require('../utils/errors');
const { getLoyaltyByUserId, listRewards, getCycleLength, listRewardTypes } = require('../services/loyalty');
const { query } = require('../db');

const router = express.Router();

router.use(requireAuth);

router.get('/loyalty', requireRoles('customer'), async (req, res, next) => {
  try {
    const account = await getLoyaltyByUserId(req.user.id);
    if (!account) throw new AppError(404, 'Loyalty account not found');

    const [available, recentEvents, cycleLength, catalog] = await Promise.all([
      listRewards(account.id, 'available'),
      query(
        `SELECT id, stamps_before, stamps_after, cycle_reset, created_at
         FROM stamp_events
         WHERE loyalty_account_id = :id
         ORDER BY created_at DESC
         LIMIT 20`,
        { id: account.id }
      ),
      getCycleLength(),
      listRewardTypes({ includeInactive: false }),
    ]);

    res.json({
      qr_token: account.qr_token,
      current_stamps: account.current_stamps,
      lifetime_stamps: account.lifetime_stamps,
      cycle_length: cycleLength,
      reward_catalog: catalog,
      available_rewards: available,
      recent_stamps: recentEvents,
    });
  } catch (err) {
    next(err);
  }
});

router.get('/rewards', requireRoles('customer'), async (req, res, next) => {
  try {
    const account = await getLoyaltyByUserId(req.user.id);
    if (!account) throw new AppError(404, 'Loyalty account not found');
    const status = req.query.status || null;
    if (status && !['available', 'redeemed', 'cancelled', 'expired'].includes(status)) {
      throw new AppError(400, 'Invalid status filter');
    }
    const rewards = await listRewards(account.id, status);
    res.json({ rewards });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
