export function notFoundHandler(req, res) {
  res.status(404).json({
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
}

export function errorHandler(err, req, res, _next) {
  if (err?.type === 'entity.parse.failed') {
    return res.status(400).json({
      message: 'Malformed JSON in request body.',
    });
  }

  // PostgreSQL unique constraint violation
  if (err?.code === '23505') {
    return res.status(409).json({
      message: 'A record with that value already exists.',
    });
  }

  // PostgreSQL check/foreign-key constraint violation
  if (err?.code === '23514' || err?.code === '23503') {
    return res.status(400).json({
      message: 'Submitted data failed database validation.',
    });
  }

  console.error('Unhandled API error:', err);

  const statusCode = err.statusCode || 500;
  return res.status(statusCode).json({
    message:
      statusCode >= 500
        ? 'An unexpected server error occurred. Please try again.'
        : err.message,
  });
}
