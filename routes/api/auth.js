const router = require('express').Router();
const rateLimit = require('express-rate-limit');
const User = require('../../models/User');
const { ApiError, asyncHandler } = require('../../utils/errors');
const { signToken, setAuthCookie, clearAuthCookie } = require('../../utils/token');
const { protect } = require('../../middleware/auth');
const { isEmail, cleanText } = require('../../utils/helpers');

// Slows down password guessing: at most 30 auth attempts per IP every 15 minutes.
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many attempts, please try again later' },
});

// POST /api/auth/register
router.post('/register', authLimiter, asyncHandler(async (req, res) => {
  const name = cleanText(req.body.name, 60);
  const email = cleanText(req.body.email, 120).toLowerCase();
  const password = typeof req.body.password === 'string' ? req.body.password : '';

  if (!name) throw new ApiError(400, 'Name is required');
  if (!isEmail(email)) throw new ApiError(400, 'Enter a valid email');
  if (password.length < 6) throw new ApiError(400, 'Password must be at least 6 characters');
  if (password.length > 72) throw new ApiError(400, 'Password must be at most 72 characters'); // bcrypt limit

  if (await User.exists({ email })) throw new ApiError(409, 'Email already registered');

  const user = await User.create({ name, email, password }); // password is hashed in the model
  setAuthCookie(res, signToken(user.id));
  res.status(201).json({ user });
}));

// POST /api/auth/login
router.post('/login', authLimiter, asyncHandler(async (req, res) => {
  const email = cleanText(req.body.email, 120).toLowerCase();
  const password = typeof req.body.password === 'string' ? req.body.password : '';

  const user = await User.findOne({ email }).select('+password');
  const valid = user && password && (await user.comparePassword(password));
  // Same message for unknown email and wrong password, so attackers cannot find registered emails.
  if (!valid) throw new ApiError(401, 'Invalid email or password');

  setAuthCookie(res, signToken(user.id));
  res.json({ user });
}));

// POST /api/auth/logout
router.post('/logout', (req, res) => {
  clearAuthCookie(res);
  res.json({ message: 'Logged out' });
});

// GET /api/auth/me
router.get('/me', protect, (req, res) => {
  res.json({ user: req.user });
});

module.exports = router;
