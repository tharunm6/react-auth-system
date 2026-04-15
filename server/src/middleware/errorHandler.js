const isProd = process.env.NODE_ENV === 'production';

const errorHandler = (err, _req, res, _next) => {
  // Log full error in development; suppress in production to avoid leaking internals
  if (!isProd) console.error(err);

  // Mongoose duplicate key
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue)[0];
    return res.status(409).json({ error: `${field} is already in use` });
  }

  // Mongoose validation error
  if (err.name === 'ValidationError') {
    const messages = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({ error: messages.join(', ') });
  }

  const status = err.statusCode || err.status || 500;

  // In production, never expose internal error messages for 5xx responses
  const message =
    isProd && status >= 500
      ? 'Internal server error'
      : err.message || 'Internal server error';

  res.status(status).json({ error: message });
};

module.exports = { errorHandler };
