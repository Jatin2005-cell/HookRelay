
export function errorHandler(err, req, res, next) {
  const statusCode = err.statusCode || 500;

  const logContext = {
    requestId: req.id,
    method: req.method,
    url: req.originalUrl,
    statusCode,
    err,
  };

  if (statusCode >= 500) {
    req.log?.error(logContext, "Internal server error");
  } else {
    req.log?.warn(logContext, "Request rejected");
  }

  res.status(statusCode).json({
    success: false,
    message:
      statusCode >= 500
        ? "Internal server error"
        : err.message,
    ...(err.details ? { details: err.details } : {}),
    requestId: req.id,
  });
}

