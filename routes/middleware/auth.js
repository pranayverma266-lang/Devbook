const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { ApiError, asyncHandler } = require('../utils/errors');

// Accepts the token from the HTTP-only cookie, or from "Authorization: Bearer <token>".
const readToken = (req) => {
  if (req.cookies && req.cookies.token) return req.cookies.token;
  const header = req.headers.authorization || '';
  return header.startsWith('Bearer ') ? header.slice(7) : null;
};

async function loadUser(req) {
  const token = readToken(req);
  if (!token) return null;
  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET);
  } catch (err) {
    return null; // expired or tampered token
  }
  return User.findById(payload.id);
}

// Route is accessible only to logged-in users.
const protect = asyncHandler(async (req, res, next) => {
  const user = await loadUser(req);
  if (!user) throw new ApiError(401, 'Please log in to continue');
  req.user = user;
  next();
});

// Route works for guests too; req.user is set when a valid token is present.
const optionalAuth = asyncHandler(async (req, res, next) => {
  req.user = await loadUser(req);
  next();
});

module.exports = { protect, optionalAuth };
