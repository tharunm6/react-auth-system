const ALWAYS_REQUIRED = [
  'MONGO_URI',
  'JWT_SECRET',
  'JWT_REFRESH_SECRET',
  'CLIENT_URL',
];

// Email credentials must be set in production; dev can omit them
const PROD_REQUIRED = [
  'EMAIL_HOST',
  'EMAIL_PORT',
  'EMAIL_USER',
  'EMAIL_PASS',
  'EMAIL_FROM',
];

const validateEnv = () => {
  const required = process.env.NODE_ENV === 'production'
    ? [...ALWAYS_REQUIRED, ...PROD_REQUIRED]
    : ALWAYS_REQUIRED;

  const missing = required.filter((key) => !process.env[key]);
  if (missing.length) {
    console.error(`Missing required environment variables:\n  ${missing.join('\n  ')}`);
    process.exit(1);
  }
};

module.exports = validateEnv;
