class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

// Forwards errors from async route handlers to the central error middleware.
const asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

module.exports = { ApiError, asyncHandler };
