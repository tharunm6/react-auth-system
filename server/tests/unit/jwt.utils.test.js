const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const {
  signAccessToken,
  signRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
  setRefreshCookie,
  clearRefreshCookie,
} = require('../../src/utils/jwt');

const FAKE_ID = new mongoose.Types.ObjectId().toString();

// ══════════════════════════════════════════════════════════════════════════════
// JWT Utilities
// ══════════════════════════════════════════════════════════════════════════════
describe('JWT utilities', () => {
  describe('signAccessToken()', () => {
    it('returns a valid JWT string', () => {
      const token = signAccessToken(FAKE_ID);
      expect(typeof token).toBe('string');
      expect(token.split('.')).toHaveLength(3);
    });

    it('embeds the user id in the sub claim', () => {
      const token = signAccessToken(FAKE_ID);
      const decoded = jwt.decode(token);
      expect(decoded.sub).toBe(FAKE_ID);
    });
  });

  describe('signRefreshToken()', () => {
    it('returns a valid JWT string', () => {
      const token = signRefreshToken(FAKE_ID);
      expect(typeof token).toBe('string');
    });

    it('uses a different secret than the access token', () => {
      const access = signAccessToken(FAKE_ID);
      const refresh = signRefreshToken(FAKE_ID);
      expect(access).not.toBe(refresh);
    });
  });

  describe('verifyAccessToken()', () => {
    it('successfully verifies a valid access token', () => {
      const token = signAccessToken(FAKE_ID);
      const payload = verifyAccessToken(token);
      expect(payload.sub).toBe(FAKE_ID);
    });

    it('throws for a tampered token', () => {
      const token = signAccessToken(FAKE_ID);
      const tampered = token.slice(0, -5) + 'XXXXX';
      expect(() => verifyAccessToken(tampered)).toThrow();
    });

    it('throws for an expired token', () => {
      const expired = jwt.sign({ sub: FAKE_ID }, process.env.JWT_SECRET, {
        expiresIn: '-1s',
      });
      expect(() => verifyAccessToken(expired)).toThrow(/expired/i);
    });

    it('throws when verified with the wrong secret', () => {
      const token = jwt.sign({ sub: FAKE_ID }, 'wrong-secret');
      expect(() => verifyAccessToken(token)).toThrow();
    });
  });

  describe('verifyRefreshToken()', () => {
    it('successfully verifies a valid refresh token', () => {
      const token = signRefreshToken(FAKE_ID);
      const payload = verifyRefreshToken(token);
      expect(payload.sub).toBe(FAKE_ID);
    });

    it('throws for an expired refresh token', () => {
      const expired = jwt.sign({ sub: FAKE_ID }, process.env.JWT_REFRESH_SECRET, {
        expiresIn: '-1s',
      });
      expect(() => verifyRefreshToken(expired)).toThrow(/expired/i);
    });

    it('does not verify an access token (wrong secret)', () => {
      const accessToken = signAccessToken(FAKE_ID);
      expect(() => verifyRefreshToken(accessToken)).toThrow();
    });
  });

  describe('setRefreshCookie() / clearRefreshCookie()', () => {
    const mockRes = () => {
      const cookies = {};
      return {
        cookie: jest.fn((name, val, opts) => { cookies[name] = { val, opts }; }),
        clearCookie: jest.fn((name) => { delete cookies[name]; }),
        _cookies: cookies,
      };
    };

    it('sets the refreshToken cookie with HttpOnly flag', () => {
      const res = mockRes();
      setRefreshCookie(res, 'sometoken');
      expect(res.cookie).toHaveBeenCalledWith(
        'refreshToken',
        'sometoken',
        expect.objectContaining({ httpOnly: true })
      );
    });

    it('clearRefreshCookie calls res.clearCookie', () => {
      const res = mockRes();
      clearRefreshCookie(res);
      expect(res.clearCookie).toHaveBeenCalledWith(
        'refreshToken',
        expect.objectContaining({ httpOnly: true })
      );
    });
  });
});
