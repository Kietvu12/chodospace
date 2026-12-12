'use strict';

const express = require('express');
const cors = require('cors');
const authRoutes = require('./routes/auth');
const meRoutes = require('./routes/me');
const staffRoutes = require('./routes/staff');
const adminRoutes = require('./routes/admin');
const { notFound, errorHandler } = require('./middleware/error');

const app = express();

app.use(cors());
app.use(express.json({ limit: '1mb' }));

function health(_req, res) {
  res.json({ ok: true, service: 'chodo-loyalty-api' });
}
app.get('/health', health);
app.get('/api/health', health);

app.use('/api/auth', authRoutes);
app.use('/api/me', meRoutes);
app.use('/api/staff', staffRoutes);
app.use('/api/admin', adminRoutes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;
