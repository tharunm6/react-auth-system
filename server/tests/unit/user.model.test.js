const User = require('../../src/models/User');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');

const BASE_USER = { name: 'Test', email: 'model@example.com', password: 'Password1' };

// ══════════════════════════════════════════════════════════════════════════════
// User Model
// ══════════════════════════════════════════════════════════════════════════════
describe('User Model', () => {
  describe('password hashing', () => {
    it('hashes the password before saving', async () => {
      const user = await User.create(BASE_USER);
      const stored = await User.findById(user._id).select('+password');
      expect(stored.password).not.toBe('Password1');
      expect(stored.password).toMatch(/^\$2[ab]\$/);
    });

    it('does not re-hash the password when other fields are updated', async () => {
      const user = await User.create(BASE_USER);
      const stored = await User.findById(user._id).select('+password');
      const hashBefore = stored.password;
      stored.name = 'Updated Name';
      await stored.save();
      const stored2 = await User.findById(user._id).select('+password');
      expect(stored2.password).toBe(hashBefore);
    });
  });

  describe('comparePassword()', () => {
    it('returns true for the correct password', async () => {
      const user = await User.create(BASE_USER);
      const stored = await User.findById(user._id).select('+password');
      expect(await stored.comparePassword('Password1')).toBe(true);
    });

    it('returns false for a wrong password', async () => {
      const user = await User.create(BASE_USER);
      const stored = await User.findById(user._id).select('+password');
      expect(await stored.comparePassword('WrongPass1')).toBe(false);
    });
  });

  describe('createEmailVerificationToken()', () => {
    it('returns a raw token', async () => {
      const user = await User.create(BASE_USER);
      const raw = user.createEmailVerificationToken();
      expect(typeof raw).toBe('string');
      expect(raw.length).toBeGreaterThan(0);
    });

    it('stores a SHA-256 hash of the token, not the raw value', async () => {
      const user = await User.create(BASE_USER);
      const raw = user.createEmailVerificationToken();
      const expected = crypto.createHash('sha256').update(raw).digest('hex');
      expect(user.emailVerificationToken).toBe(expected);
    });

    it('sets an expiry 24 hours in the future', async () => {
      const user = await User.create(BASE_USER);
      user.createEmailVerificationToken();
      const diff = user.emailVerificationExpires - Date.now();
      expect(diff).toBeGreaterThan(23 * 60 * 60 * 1000); // > 23 h
      expect(diff).toBeLessThanOrEqual(24 * 60 * 60 * 1000); // <= 24 h
    });
  });

  describe('createPasswordResetToken()', () => {
    it('returns a raw token', async () => {
      const user = await User.create(BASE_USER);
      const raw = user.createPasswordResetToken();
      expect(typeof raw).toBe('string');
    });

    it('stores a SHA-256 hash of the token', async () => {
      const user = await User.create(BASE_USER);
      const raw = user.createPasswordResetToken();
      const expected = crypto.createHash('sha256').update(raw).digest('hex');
      expect(user.passwordResetToken).toBe(expected);
    });

    it('sets an expiry 1 hour in the future', async () => {
      const user = await User.create(BASE_USER);
      user.createPasswordResetToken();
      const diff = user.passwordResetExpires - Date.now();
      expect(diff).toBeGreaterThan(59 * 60 * 1000); // > 59 min
      expect(diff).toBeLessThanOrEqual(60 * 60 * 1000); // <= 60 min
    });
  });

  describe('schema constraints', () => {
    it('stores email in lowercase', async () => {
      const user = await User.create({ ...BASE_USER, email: 'UPPER@EXAMPLE.COM' });
      expect(user.email).toBe('upper@example.com');
    });

    it('rejects an invalid email format', async () => {
      await expect(
        User.create({ ...BASE_USER, email: 'notanemail' })
      ).rejects.toThrow();
    });

    it('rejects a password shorter than 8 characters', async () => {
      await expect(
        User.create({ ...BASE_USER, email: 'short@example.com', password: 'Ab1' })
      ).rejects.toThrow();
    });

    it('does not return password by default', async () => {
      await User.create(BASE_USER);
      const user = await User.findOne({ email: BASE_USER.email });
      expect(user.password).toBeUndefined();
    });
  });
});
