// Runs before any module is required — safe place to set env vars
process.env.NODE_ENV = 'test';
process.env.MONGO_URI = 'mongodb://127.0.0.1/placeholder'; // overridden in setup.js
process.env.JWT_SECRET = 'test-jwt-secret-must-be-at-least-32-characters-long!!';
process.env.JWT_EXPIRES_IN = '15m';
process.env.JWT_REFRESH_SECRET = 'test-refresh-secret-must-be-at-least-32-chars!!';
process.env.JWT_REFRESH_EXPIRES_IN = '7d';
process.env.CLIENT_URL = 'http://localhost:3000';
process.env.EMAIL_FROM = 'test@example.com';
process.env.EMAIL_HOST = 'smtp.test.com';
process.env.EMAIL_PORT = '587';
process.env.EMAIL_USER = 'testuser';
process.env.EMAIL_PASS = 'testpass';
