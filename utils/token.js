const jwt = require('jsonwebtoken');

const COOKIE_MAX_AGE = 7 * 24 * 60 * 60 * 1000; // 7 days, matches the default JWT lifetime

const signToken = (userId) =>
  jwt.sign({ id: userId }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '7d' });

const cookieBase = () => ({
  httpOnly: true, // JavaScript in the browser cannot read this cookie (protects against XSS theft)
  sameSite: 'lax', // blocks the cookie on most cross-site form posts (basic CSRF protection)
  secure: process.env.NODE_ENV === 'production', // HTTPS only in production
});

const setAuthCookie = (res, token) => res.cookie('token', token, { ...cookieBase(), maxAge: COOKIE_MAX_AGE });
const clearAuthCookie = (res) => res.clearCookie('token', cookieBase());

module.exports = { signToken, setAuthCookie, clearAuthCookie };
