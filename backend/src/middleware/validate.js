const AppError = require('../utils/AppError');

function validate(schema, source = 'body') {
  return (req, res, next) => {
    const result = schema.safeParse(req[source]);

    if (!result.success) {
      const message = result.error.issues.map(({ path, message }) => (
        path.length ? `${path.join('.')}: ${message}` : message
      )).join('; ');

      return next(new AppError(message, 400));
    }

    // Express 5 exposes req.query as a getter, so define the parsed value directly.
    Object.defineProperty(req, source, {
      value: result.data,
      configurable: true,
      enumerable: true,
      writable: true,
    });

    return next();
  };
}

module.exports = validate;
