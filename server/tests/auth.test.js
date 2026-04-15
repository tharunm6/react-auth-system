const request = require('supertest');
const crypto = require('crypto');
const mongoose = require('mongoose');
const app = require('../src/app');
const User = require('../src/models/User');

// Mock email so nothing is actually sent
jest.mock('../src/utils/email', () => ({
  sendVerificationEmail: jest.fn().mockResolvedValue(undefined),
  sendPasswordResetEmail: jest.fn().mockResolvedValue(undefined),
}));

const { sendVerificationEmail, sendPasswordResetEmail } = require('../src/utils/email');

// ─── Shared test data ──────────────────────────────────────────────────────────
const VALID_USER = { name: 'Jane Doe', email: 'jane@example.com', password: 'Password1' };

// ─── Helpers ───────────────────────────────────────────────────────────────────
const register = (data = VALID_USER) =>
  request(app).post('/api/auth/register').send(data);

const getVerificationToken = () => sendVerificationEmail.mock.calls.at(-1)[1];
const getResetToken = () => sendPasswordResetEmail.mock.calls.at(-1)[1];

const registerAndVerify = async (data = VALID_USER) => {
  await register(data);
  const token = getVerificationToken();
  await request(app).get(`/api/auth/verify-email?token=${token}`);
};

const login = (credentials = { email: VALID_USER.email, password: VALID_USER.password }) =>
  request(app).post('/api/auth/login').send(credentials);

const registerVerifyAndLogin = async (data = VALID_USER) => {
  await registerAndVerify(data);
  return login({ email: data.email, password: data.password });
};

// ══════════════════════════════════════════════════════════════════════════════
// POST /api/auth/register
// ══════════════════════════════════════════════════════════════════════════════
describe('POST /api/auth/register', () => {
  it('registers a new user and returns 201', async () => {
    const res = await register();
    expect(res.status).toBe(201);
    expect(res.body.message).toMatch(/check your email/i);
  });

  it('sends a verification email', async () => {
    await register();
    expect(sendVerificationEmail).toHaveBeenCalledTimes(1);
    expect(sendVerificationEmail).toHaveBeenCalledWith(VALID_USER.email, expect.any(String));
  });

  it('stores the password hashed, not plain-text', async () => {
    await register();
    const user = await User.findOne({ email: VALID_USER.email }).select('+password');
    expect(user.password).not.toBe(VALID_USER.password);
    expect(user.password).toMatch(/^\$2[ab]\$/); // bcrypt hash prefix
  });

  it('returns 409 for a duplicate email', async () => {
    await register();
    const res = await register();
    expect(res.status).toBe(409);
    expect(res.body.error).toMatch(/already in use/i);
  });

  it('returns 422 when name is missing', async () => {
    const res = await register({ ...VALID_USER, name: '' });
    expect(res.status).toBe(422);
  });

  it('returns 422 for an invalid email', async () => {
    const res = await register({ ...VALID_USER, email: 'not-an-email' });
    expect(res.status).toBe(422);
  });

  it('returns 422 when password is shorter than 8 characters', async () => {
    const res = await register({ ...VALID_USER, password: 'Ab1' });
    expect(res.status).toBe(422);
  });

  it('returns 422 when password has no uppercase letter', async () => {
    const res = await register({ ...VALID_USER, password: 'password1' });
    expect(res.status).toBe(422);
  });

  it('returns 422 when password has no number', async () => {
    const res = await register({ ...VALID_USER, password: 'Password' });
    expect(res.status).toBe(422);
  });
});

// ══════════════════════════════════════════════════════════════════════════════
// GET /api/auth/verify-email
// ══════════════════════════════════════════════════════════════════════════════
describe('GET /api/auth/verify-email', () => {
  beforeEach(async () => {
    await register();
  });

  it('verifies the email with a valid token', async () => {
    const token = getVerificationToken();
    const res = await request(app).get(`/api/auth/verify-email?token=${token}`);
    expect(res.status).toBe(200);
    expect(res.body.message).toMatch(/verified successfully/i);
  });

  it('marks the user as verified in the database', async () => {
    const token = getVerificationToken();
    await request(app).get(`/api/auth/verify-email?token=${token}`);
    const user = await User.findOne({ email: VALID_USER.email });
    expect(user.isEmailVerified).toBe(true);
  });

  it('clears the verification token after use', async () => {
    const token = getVerificationToken();
    await request(app).get(`/api/auth/verify-email?token=${token}`);
    const user = await User.findOne({ email: VALID_USER.email })
      .select('+emailVerificationToken');
    expect(user.emailVerificationToken).toBeUndefined();
  });

  it('returns 400 when no token is provided', async () => {
    const res = await request(app).get('/api/auth/verify-email');
    expect(res.status).toBe(400);
  });

  it('returns 400 for an invalid token', async () => {
    const res = await request(app).get('/api/auth/verify-email?token=invalidtoken');
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/invalid or has expired/i);
  });

  it('returns 400 for an expired token', async () => {
    // Manually expire the token in the DB
    const raw = 'rawtoken123';
    await User.updateOne(
      { email: VALID_USER.email },
      {
        emailVerificationToken: crypto.createHash('sha256').update(raw).digest('hex'),
        emailVerificationExpires: new Date(Date.now() - 1000), // 1 second ago
      }
    );
    const res = await request(app).get(`/api/auth/verify-email?token=${raw}`);
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/invalid or has expired/i);
  });

  it('returns 400 when the same token is used twice', async () => {
    const token = getVerificationToken();
    await request(app).get(`/api/auth/verify-email?token=${token}`);
    const res = await request(app).get(`/api/auth/verify-email?token=${token}`);
    expect(res.status).toBe(400);
  });
});

// ══════════════════════════════════════════════════════════════════════════════
// POST /api/auth/login
// ══════════════════════════════════════════════════════════════════════════════
describe('POST /api/auth/login', () => {
  beforeEach(async () => {
    await registerAndVerify();
  });

  it('logs in a verified user and returns an access token', async () => {
    const res = await login();
    expect(res.status).toBe(200);
    expect(res.body.accessToken).toBeDefined();
    expect(res.body.user.email).toBe(VALID_USER.email);
    expect(res.body.user.isEmailVerified).toBe(true);
  });

  it('sets an httpOnly refresh token cookie', async () => {
    const res = await login();
    const cookies = res.headers['set-cookie'];
    expect(cookies).toBeDefined();
    const refreshCookie = cookies.find((c) => c.startsWith('refreshToken='));
    expect(refreshCookie).toBeDefined();
    expect(refreshCookie).toMatch(/HttpOnly/i);
  });

  it('does not expose the password in the response', async () => {
    const res = await login();
    expect(JSON.stringify(res.body)).not.toContain('password');
  });

  it('returns 401 for a wrong password', async () => {
    const res = await login({ email: VALID_USER.email, password: 'WrongPass1' });
    expect(res.status).toBe(401);
    expect(res.body.error).toMatch(/invalid email or password/i);
  });

  it('returns 401 for a non-existent email (same message to prevent enumeration)', async () => {
    const res = await login({ email: 'ghost@example.com', password: VALID_USER.password });
    expect(res.status).toBe(401);
    expect(res.body.error).toMatch(/invalid email or password/i);
  });

  it('returns 403 when the email is not yet verified', async () => {
    // Register a fresh user without verifying
    await register({ ...VALID_USER, email: 'unverified@example.com' });
    const res = await login({ email: 'unverified@example.com', password: VALID_USER.password });
    expect(res.status).toBe(403);
    expect(res.body.error).toMatch(/verify your email/i);
  });

  it('returns 422 when email is missing', async () => {
    const res = await login({ password: VALID_USER.password });
    expect(res.status).toBe(422);
  });

  it('returns 422 when password is missing', async () => {
    const res = await login({ email: VALID_USER.email });
    expect(res.status).toBe(422);
  });
});

// ══════════════════════════════════════════════════════════════════════════════
// POST /api/auth/refresh
// ══════════════════════════════════════════════════════════════════════════════
describe('POST /api/auth/refresh', () => {
  let cookies;

  beforeEach(async () => {
    const res = await registerVerifyAndLogin();
    cookies = res.headers['set-cookie'];
  });

  it('issues a new access token with a valid refresh cookie', async () => {
    const res = await request(app).post('/api/auth/refresh').set('Cookie', cookies);
    expect(res.status).toBe(200);
    expect(res.body.accessToken).toBeDefined();
  });

  it('rotates the refresh token on every refresh', async () => {
    // Extract the raw token value from the cookie string
    const extractToken = (cookieArr) =>
      cookieArr.find((c) => c.startsWith('refreshToken=')).split(';')[0].split('=')[1];

    const firstToken = extractToken(cookies);
    const res = await request(app).post('/api/auth/refresh').set('Cookie', cookies);
    const secondToken = extractToken(res.headers['set-cookie']);
    expect(secondToken).not.toBe(firstToken);
  });

  it('returns 401 when no refresh cookie is present', async () => {
    const res = await request(app).post('/api/auth/refresh');
    expect(res.status).toBe(401);
  });

  it('returns 401 for an invalid refresh token', async () => {
    const res = await request(app)
      .post('/api/auth/refresh')
      .set('Cookie', ['refreshToken=invalidtoken; Path=/; HttpOnly']);
    expect(res.status).toBe(401);
  });

  it('detects refresh token reuse and returns 401', async () => {
    // Use the token once to rotate it
    await request(app).post('/api/auth/refresh').set('Cookie', cookies);
    // Attempt to reuse the original (now invalidated) token
    const res = await request(app).post('/api/auth/refresh').set('Cookie', cookies);
    expect(res.status).toBe(401);
    expect(res.body.error).toMatch(/reuse detected/i);
  });

  it('clears the stored refresh token from DB on reuse detection', async () => {
    await request(app).post('/api/auth/refresh').set('Cookie', cookies);
    await request(app).post('/api/auth/refresh').set('Cookie', cookies); // reuse
    const user = await User.findOne({ email: VALID_USER.email }).select('+refreshToken');
    expect(user.refreshToken).toBeUndefined();
  });
});

// ══════════════════════════════════════════════════════════════════════════════
// POST /api/auth/logout
// ══════════════════════════════════════════════════════════════════════════════
describe('POST /api/auth/logout', () => {
  it('clears the refresh cookie and returns 200', async () => {
    const loginRes = await registerVerifyAndLogin();
    const cookies = loginRes.headers['set-cookie'];
    const res = await request(app).post('/api/auth/logout').set('Cookie', cookies);
    expect(res.status).toBe(200);
    const clearedCookie = res.headers['set-cookie']?.find((c) =>
      c.startsWith('refreshToken=;')
    );
    expect(clearedCookie).toBeDefined();
  });

  it('removes the refresh token from the database', async () => {
    const loginRes = await registerVerifyAndLogin();
    const cookies = loginRes.headers['set-cookie'];
    await request(app).post('/api/auth/logout').set('Cookie', cookies);
    const user = await User.findOne({ email: VALID_USER.email }).select('+refreshToken');
    expect(user.refreshToken).toBeUndefined();
  });

  it('succeeds gracefully even without a refresh cookie', async () => {
    const res = await request(app).post('/api/auth/logout');
    expect(res.status).toBe(200);
  });
});

// ══════════════════════════════════════════════════════════════════════════════
// POST /api/auth/forgot-password
// ══════════════════════════════════════════════════════════════════════════════
describe('POST /api/auth/forgot-password', () => {
  beforeEach(async () => {
    await registerAndVerify();
  });

  it('returns a generic success message for an existing email', async () => {
    const res = await request(app)
      .post('/api/auth/forgot-password')
      .send({ email: VALID_USER.email });
    expect(res.status).toBe(200);
    expect(res.body.message).toMatch(/if an account/i);
  });

  it('sends a password reset email to an existing user', async () => {
    await request(app)
      .post('/api/auth/forgot-password')
      .send({ email: VALID_USER.email });
    expect(sendPasswordResetEmail).toHaveBeenCalledWith(VALID_USER.email, expect.any(String));
  });

  it('returns the same generic message for a non-existent email (no enumeration)', async () => {
    const res = await request(app)
      .post('/api/auth/forgot-password')
      .send({ email: 'ghost@example.com' });
    expect(res.status).toBe(200);
    expect(res.body.message).toMatch(/if an account/i);
  });

  it('does NOT send an email for a non-existent address', async () => {
    await request(app)
      .post('/api/auth/forgot-password')
      .send({ email: 'ghost@example.com' });
    expect(sendPasswordResetEmail).not.toHaveBeenCalled();
  });

  it('returns 422 for an invalid email format', async () => {
    const res = await request(app)
      .post('/api/auth/forgot-password')
      .send({ email: 'not-valid' });
    expect(res.status).toBe(422);
  });
});

// ══════════════════════════════════════════════════════════════════════════════
// POST /api/auth/reset-password
// ══════════════════════════════════════════════════════════════════════════════
describe('POST /api/auth/reset-password', () => {
  const NEW_PASSWORD = 'NewPassword2';
  let resetToken;

  beforeEach(async () => {
    await registerAndVerify();
    await request(app)
      .post('/api/auth/forgot-password')
      .send({ email: VALID_USER.email });
    resetToken = getResetToken();
  });

  it('resets the password with a valid token', async () => {
    const res = await request(app)
      .post(`/api/auth/reset-password?token=${resetToken}`)
      .send({ password: NEW_PASSWORD });
    expect(res.status).toBe(200);
    expect(res.body.message).toMatch(/reset successful/i);
  });

  it('old password no longer works after reset', async () => {
    await request(app)
      .post(`/api/auth/reset-password?token=${resetToken}`)
      .send({ password: NEW_PASSWORD });
    const res = await login({ email: VALID_USER.email, password: VALID_USER.password });
    expect(res.status).toBe(401);
  });

  it('new password works after reset', async () => {
    await request(app)
      .post(`/api/auth/reset-password?token=${resetToken}`)
      .send({ password: NEW_PASSWORD });
    const res = await login({ email: VALID_USER.email, password: NEW_PASSWORD });
    expect(res.status).toBe(200);
    expect(res.body.accessToken).toBeDefined();
  });

  it('invalidates all active sessions after reset', async () => {
    // Login to get a refresh token, then reset password
    const loginRes = await login();
    const cookies = loginRes.headers['set-cookie'];
    await request(app)
      .post(`/api/auth/reset-password?token=${resetToken}`)
      .send({ password: NEW_PASSWORD });
    // The old refresh token should no longer work
    const refreshRes = await request(app).post('/api/auth/refresh').set('Cookie', cookies);
    expect(refreshRes.status).toBe(401);
  });

  it('returns 400 when no token is provided', async () => {
    const res = await request(app)
      .post('/api/auth/reset-password')
      .send({ password: NEW_PASSWORD });
    expect(res.status).toBe(400);
  });

  it('returns 400 for an invalid token', async () => {
    const res = await request(app)
      .post('/api/auth/reset-password?token=badtoken')
      .send({ password: NEW_PASSWORD });
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/invalid or has expired/i);
  });

  it('returns 400 for an expired token', async () => {
    const raw = 'expiredtoken';
    await User.updateOne(
      { email: VALID_USER.email },
      {
        passwordResetToken: crypto.createHash('sha256').update(raw).digest('hex'),
        passwordResetExpires: new Date(Date.now() - 1000),
      }
    );
    const res = await request(app)
      .post(`/api/auth/reset-password?token=${raw}`)
      .send({ password: NEW_PASSWORD });
    expect(res.status).toBe(400);
  });

  it('returns 422 for a password that is too short', async () => {
    const res = await request(app)
      .post(`/api/auth/reset-password?token=${resetToken}`)
      .send({ password: 'Ab1' });
    expect(res.status).toBe(422);
  });

  it('returns 422 for a password with no uppercase letter', async () => {
    const res = await request(app)
      .post(`/api/auth/reset-password?token=${resetToken}`)
      .send({ password: 'newpassword1' });
    expect(res.status).toBe(422);
  });

  it('returns 422 for a password with no number', async () => {
    const res = await request(app)
      .post(`/api/auth/reset-password?token=${resetToken}`)
      .send({ password: 'NewPassword' });
    expect(res.status).toBe(422);
  });
});
