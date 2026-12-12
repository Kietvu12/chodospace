'use strict';

const { AppError } = require('../utils/errors');

function notFound(_req, _res, next) {
  next(new AppError(404, 'Not found'));
}

function errorHandler(err, _req, res, _next) {
  if (err && err.code === 'ER_DUP_ENTRY') {
    return res.status(409).json({ error: 'Duplicate entry', details: err.sqlMessage });
  }

  const status = err instanceof AppError ? err.status : 500;
  const body = {
    error: err.message || 'Internal server error',
  };
  if (err instanceof AppError && err.details) body.details = err.details;
  if (status >= 500) console.error(err);
  res.status(status).json(body);
}

module.exports = { notFound, errorHandler };
