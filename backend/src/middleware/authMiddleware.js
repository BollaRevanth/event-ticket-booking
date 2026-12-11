const authService = require('../services/authService');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

const authenticate = asyncHandler(async (req, res, next) => {
  const authorization = req.get('Authorization');
  const bearerToken = authorization?.match(/^Bearer[ \t]+(\S+)$/i)?.[1];
  const token = bearerToken || req.cookies?.token;

  if (!token) {
    throw new AppError('Authentication required', 401);
  }

  req.user = await authService.getAuthenticatedUser(token);
  next();
});

function requireAdmin(req, res, next) {
  if (!req.user) {
    return next(new AppError('Authentication required', 401));
  }

  if (req.user.role !== 'ADMIN') {
    return next(new AppError('Admin access required', 403));
  }

  return next();
}

module.exports = { authenticate, requireAdmin };
