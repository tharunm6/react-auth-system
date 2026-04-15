const { Router } = require('express');
const { body } = require('express-validator');
const rateLimit = require('express-rate-limit');
const {
  register,
  verifyEmail,
  login,
  refreshToken,
  logout,
  forgotPassword,
  resetPassword,
} = require('../controllers/authController');
const { validate } = require('../middleware/validate');

const router = Router();

// Strict rate-limit — only active in production (5 req / 15 min)
const strictLimiter = process.env.NODE_ENV === 'production'
  ? rateLimit({
      windowMs: 15 * 60 * 1000,
      max: 5,
      message: { error: 'Too many attempts, please try again later.' },
      standardHeaders: true,
      legacyHeaders: false,
    })
  : (_req, _res, next) => next(); // no-op in development

// ── Register ────────────────────────────────────────────────────────────────
router.post(
  '/register',
  strictLimiter,
  validate([
    body('name').trim().notEmpty().withMessage('Name is required'),
    body('email').isEmail().normalizeEmail().withMessage('Valid email required'),
    body('password')
      .isLength({ min: 8 })
      .withMessage('Password must be at least 8 characters')
      .matches(/[A-Z]/)
      .withMessage('Password must contain an uppercase letter')
      .matches(/[0-9]/)
      .withMessage('Password must contain a number'),
  ]),
  register
);

// ── Verify email ────────────────────────────────────────────────────────────
router.get('/verify-email', verifyEmail);

// ── Login ───────────────────────────────────────────────────────────────────
router.post(
  '/login',
  strictLimiter,
  validate([
    body('email').isEmail().normalizeEmail().withMessage('Valid email required'),
    body('password').notEmpty().withMessage('Password is required'),
  ]),
  login
);

// ── Refresh access token ────────────────────────────────────────────────────
router.post('/refresh', refreshToken);

// ── Logout ──────────────────────────────────────────────────────────────────
router.post('/logout', logout);

// ── Forgot password ─────────────────────────────────────────────────────────
router.post(
  '/forgot-password',
  strictLimiter,
  validate([
    body('email').isEmail().normalizeEmail().withMessage('Valid email required'),
  ]),
  forgotPassword
);

// ── Reset password ──────────────────────────────────────────────────────────
router.post(
  '/reset-password',
  strictLimiter,
  validate([
    body('password')
      .isLength({ min: 8 })
      .withMessage('Password must be at least 8 characters')
      .matches(/[A-Z]/)
      .withMessage('Password must contain an uppercase letter')
      .matches(/[0-9]/)
      .withMessage('Password must contain a number'),
  ]),
  resetPassword
);

module.exports = router;
