const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const { protect } = require('../../src/middleware/auth');
const { signAccessToken } = require('../../src/utils/jwt');
const User = require('../../src/models/User');

// ─── Helpers ───────────────────────────────────────────────────────────────────
const mockRes = () => {
  const res = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  return res;
};

const createUser = () =>
  User.create({
    name: 'Middleware User',
    email: 'middleware@example.com',
    password: 'Password1',
    isEmailVerified: true,
  });

// ══════════════════════════════════════════════════════════════════════════════
// protect middleware
// ══════════════════════════════════════════════════════════════════════════════
describe('protect middleware', () => {
  it('calls next() and attaches user to req for a valid token', async () => {
    const user = await createUser();
    const token = signAccessToken(user._id);
    const req = { headers: { authorization: `Bearer ${token}` } };
    const res = mockRes();
    const next = jest.fn();

    await protect(req, res, next);

    expect(next).toHaveBeenCalledTimes(1);
    expect(req.user).toBeDefined();
    expect(req.user.email).toBe('middleware@example.com');
  });

  it('returns 401 when Authorization header is missing', async () => {
    const req = { headers: {} };
    const res = mockRes();
    const next = jest.fn();

    await protect(req, res, next);

    expect(next).not.toHaveBeenCalled();
    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({ error: 'Not authenticated' });
  });

  it('returns 401 when scheme is not Bearer', async () => {
    const req = { headers: { authorization: 'Basic sometoken' } };
    const res = mockRes();
    const next = jest.fn();

    await protect(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
  });

  it('returns 401 for an invalid token string', async () => {
    const req = { headers: { authorization: 'Bearer notavalidjwt' } };
    const res = mockRes();
    const next = jest.fn();

    await protect(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({ error: 'Invalid or expired token' });
  });

  it('returns 401 for an expired token', async () => {
    const user = await createUser();
    const expired = jwt.sign({ sub: user._id }, process.env.JWT_SECRET, {
      expiresIn: '-1s',
    });
    const req = { headers: { authorization: `Bearer ${expired}` } };
    const res = mockRes();
    const next = jest.fn();

    await protect(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
  });

  it('returns 401 when the user no longer exists in the database', async () => {
    const deletedId = new mongoose.Types.ObjectId();
    const token = signAccessToken(deletedId);
    const req = { headers: { authorization: `Bearer ${token}` } };
    const res = mockRes();
    const next = jest.fn();

    await protect(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({ error: 'User not found' });
  });

  it('returns 401 for a refresh token used as an access token', async () => {
    const user = await createUser();
    const { signRefreshToken } = require('../../src/utils/jwt');
    const refreshToken = signRefreshToken(user._id);
    const req = { headers: { authorization: `Bearer ${refreshToken}` } };
    const res = mockRes();
    const next = jest.fn();

    await protect(req, res, next);

    // Refresh token signed with different secret — verification fails
    expect(res.status).toHaveBeenCalledWith(401);
  });
});
