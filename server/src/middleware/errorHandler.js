export function notFoundHandler(req, res) {
  res.status(404).json({
    error: {
      message: `Route not found: ${req.method} ${req.originalUrl}`,
      fields: {},
    },
  });
}

export function errorHandler(err, req, res, _next) {
  if (err.type === 'entity.parse.failed' || (err instanceof SyntaxError && 'body' in err)) {
    return res.status(400).json({
      error: {
        message: 'Invalid JSON in request body',
        fields: {},
      },
    });
  }

  if (err.name === 'CastError') {
    return res.status(400).json({
      error: {
        message: `Invalid ${err.path || 'identifier'}: ${err.value}`,
        fields: {},
      },
    });
  }

  if (err.name === 'ValidationError' && err.errors) {
    const fields = {};
    for (const [key, detail] of Object.entries(err.errors)) {
      fields[key] = detail.message;
    }
    return res.status(400).json({
      error: {
        message: 'Validation failed',
        fields,
      },
    });
  }

  if (err.code === 11000) {
    const duplicateKey = Object.keys(err.keyPattern || {})[0];
    const fields = duplicateKey ? { [duplicateKey]: 'Already exists' } : {};
    return res.status(409).json({
      error: {
        message: duplicateKey ? `${duplicateKey} already exists` : 'Duplicate record',
        fields,
      },
    });
  }

  if (typeof err.statusCode === 'number' && err.statusCode >= 400 && err.statusCode < 500) {
    return res.status(err.statusCode).json({
      error: {
        message: err.message,
        fields: err.fields || {},
      },
    });
  }

  console.error('Unhandled error:', err.message);
  return res.status(500).json({
    error: {
      message: 'Internal server error',
      fields: {},
    },
  });
}
