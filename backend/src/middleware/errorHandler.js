const { JsonWebTokenError } = require('jsonwebtoken');
const AppError = require('../utils/AppError');

const databaseErrors = new Map([
  ['23505', new AppError('A record with that value already exists', 409)],
  ['22P02', new AppError('Invalid value', 400)],
  ['23503', new AppError('Invalid reference', 400)],
]);

function errorHandler(error, req, res, next) {
  if (res.headersSent) {
    return next(error);
  }

  let responseError = error;

  if (databaseErrors.has(error.code)) {
    responseError = databaseErrors.get(error.code);
  } else if (error instanceof JsonWebTokenError) {
    responseError = new AppError('Invalid or expired token', 401);
  } else if (error.type === 'entity.parse.failed') {
    responseError = new AppError('Malformed JSON', 400);
  } else if (error.type === 'entity.too.large') {
    responseError = new AppError('Request body too large', 413);
  }

  if (responseError instanceof AppError) {
    return res.status(responseError.statusCode).json({ error: responseError.message });
  }

  if (process.env.NODE_ENV !== 'production') {
    console.error(error);
  }

  return res.status(500).json({ error: 'Internal server error' });
}

module.exports = errorHandler;
