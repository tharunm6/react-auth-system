const request = require('supertest');
const app = require('../src/app');
const User = require('../src/models/User');
const { signAccessToken } = require('../src/utils/jwt');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');

// ─── Helpers ───────────────────────────────────────────────────────────────────
const createVerifiedUser = async (data = {}) => {
  const user = await User.create({
    name: 'Test User',
    email: 'user@example.com',
    password: 'Password1',
    isEmailVerified: true,
    ...data,
  });
  return user;
};

// ══════════════════════════════════════════════════════════════════════════════
// GET /api/user/me
// ══════════════════════════════════════════════════════════════════════════════
describe('GET /api/user/me', () => {
  it('returns the authenticated user profile', async () => {
    const user = await createVerifiedUser();
    const token = signAccessToken(user._id);
    const res = await request(app)
      .get('/api/user/me')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.user.email).toBe('user@example.com');
    expect(res.body.user.name).toBe('Test User');
    expect(res.body.user.isEmailVerified).toBe(true);
    expect(res.body.user.createdAt).toBeDefined();
  });

  it('does not expose the password in the response', async () => {
    const user = await createVerifiedUser();
    const token = signAccessToken(user._id);
    const res = await request(app)
      .get('/api/user/me')
      .set('Authorization', `Bearer ${token}`);
    expect(JSON.stringify(res.body)).not.toContain('password');
  });

  it('returns 401 when no Authorization header is provided', async () => {
    const res = await request(app).get('/api/user/me');
    expect(res.status).toBe(401);
  });

  it('returns 401 for a non-Bearer Authorization header', async () => {
    const res = await request(app)
      .get('/api/user/me')
      .set('Authorization', 'Basic sometoken');
    expect(res.status).toBe(401);
  });

  it('returns 401 for an invalid token', async () => {
    const res = await request(app)
      .get('/api/user/me')
      .set('Authorization', 'Bearer invalidtoken');
    expect(res.status).toBe(401);
    expect(res.body.error).toMatch(/invalid or expired/i);
  });

  it('returns 401 for an expired token', async () => {
    const user = await createVerifiedUser();
    const expired = jwt.sign({ sub: user._id }, process.env.JWT_SECRET, {
      expiresIn: '-1s',
    });
    const res = await request(app)
      .get('/api/user/me')
      .set('Authorization', `Bearer ${expired}`);
    expect(res.status).toBe(401);
  });

  it('returns 401 when the user no longer exists in the database', async () => {
    const deletedId = new mongoose.Types.ObjectId();
    const token = signAccessToken(deletedId);
    const res = await request(app)
      .get('/api/user/me')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(401);
    expect(res.body.error).toMatch(/user not found/i);
  });
});
