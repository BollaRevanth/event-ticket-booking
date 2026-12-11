const { rateLimit } = require('express-rate-limit');
const AppError = require('../utils/AppError');

module.exports = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  skip: () => process.env.NODE_ENV === 'test',
  handler: (req, res, next) => next(new AppError('Too many authentication requests', 429)),
});
