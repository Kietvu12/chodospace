'use strict';

const express = require('express');
const { requireAuth, requireRoles } = require('../middleware/auth');
const { AppError, assert } = require('../utils/errors');
const {
  getLoyaltyByQrToken,
  listRewards,
  scanQr,
  redeemReward,
} = require('../services/loyalty');

const router = express.Router();

router.use(requireAuth, requireRoles('staff', 'admin'));

router.get('/lookup/:qrToken', async (req, res, next) => {
  try {
    const account = await getLoyaltyByQrToken(req.params.qrToken);
    assert(account, 404, 'Loyalty QR not found');

    const available = await listRewards(account.id, 'available');
    res.json({
      customer: {
        user_id: account.user_id,
        full_name: account.full_name,
        email: account.email,
        phone: account.phone,
        is_active: Boolean(account.is_active),
      },
      loyalty: {
        qr_token: account.qr_token,
        current_stamps: account.current_stamps,
        lifetime_stamps: account.lifetime_stamps,
      },
      available_rewards: available,
    });
  } catch (err) {
    next(err);
  }
});

router.post('/scan', async (req, res, next) => {
  try {
    const qrToken = req.body.qr_token || req.body.qrToken;
    const result = await scanQr({ qrToken, staffUserId: req.user.id });
    res.status(201).json(result);
  } catch (err) {
    next(err);
  }
});

router.post('/rewards/:id/redeem', async (req, res, next) => {
  try {
    const rewardId = Number(req.params.id);
    if (!Number.isFinite(rewardId)) throw new AppError(400, 'Invalid reward id');
    const redeemed = await redeemReward({
      rewardId,
      staffUserId: req.user.id,
      qrToken: req.body.qr_token || req.body.qrToken || null,
    });
    res.json({ reward: redeemed });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
