# Auth App

A full-stack authentication system built with React, Express, and MongoDB.

## Features

- User registration with input validation
- Email verification (token expires in 24 h)
- Login with access + refresh JWT tokens
- Silent token refresh via HttpOnly cookie
- Password reset via email (token expires in 1 h)
- Protected routes (React Router)
- Rate limiting, CORS, security headers (Helmet)
- 89 unit and integration tests

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18, Vite, React Router v6, Axios |
| Backend | Node.js, Express 4 |
| Database | MongoDB, Mongoose 8 |
| Auth | JSON Web Tokens (jsonwebtoken), bcryptjs |
| Email | Nodemailer (Mailtrap for dev) |
| Testing | Jest, Supertest, mongodb-memory-server |

## Project Structure

```
simple-react-app/
├── client/                  React + Vite frontend
│   └── src/
│       ├── api/axios.js     Axios instance with silent refresh interceptor
│       ├── context/         Global auth state (AuthContext)
│       ├── components/      ProtectedRoute
│       └── pages/           Register, Login, VerifyEmail, ForgotPassword,
│                            ResetPassword, Dashboard
│
└── server/                  Express + MongoDB API
    ├── src/
    │   ├── app.js           Express app (no server listen)
    │   ├── index.js         Entry point (env validation, DB, listen)
    │   ├── config/          DB connection, env validation
    │   ├── models/          User model
    │   ├── controllers/     Auth + User controllers
    │   ├── routes/          /api/auth  /api/user
    │   ├── middleware/       protect (JWT), validate, errorHandler
    │   └── utils/           JWT helpers, email helpers
    └── tests/               89 tests across 5 suites
```

## Getting Started

### Prerequisites

- Node.js 18+
- MongoDB (local or [Atlas](https://cloud.mongodb.com) free tier)
- SMTP credentials ([Mailtrap](https://mailtrap.io) recommended for development)

### 1. Clone and install

```bash
git clone <repo-url>
cd simple-react-app

# Install server dependencies
cd server && npm install

# Install client dependencies
cd ../client && npm install
```

### 2. Configure environment

```bash
cd server
cp .env.example .env
```

Edit `server/.env`:

```env
PORT=5001
NODE_ENV=development

MONGO_URI=mongodb://localhost:27017/auth_app

# Generate with: node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
JWT_SECRET=<your-secret>
JWT_REFRESH_SECRET=<your-secret>

EMAIL_HOST=sandbox.smtp.mailtrap.io
EMAIL_PORT=2525
EMAIL_USER=<mailtrap-user>
EMAIL_PASS=<mailtrap-pass>
EMAIL_FROM=noreply@yourdomain.com

CLIENT_URL=http://localhost:3000
```

### 3. Start the servers

```bash
# Terminal 1 — API server (auto-restarts on file changes)
cd server && npm run dev

# Terminal 2 — React dev server
cd client && npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## API Reference

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/api/auth/register` | — | Register a new user |
| GET | `/api/auth/verify-email?token=` | — | Verify email address |
| POST | `/api/auth/login` | — | Login, returns access token + sets refresh cookie |
| POST | `/api/auth/refresh` | Cookie | Rotate refresh token, get new access token |
| POST | `/api/auth/logout` | Cookie | Clear refresh token |
| POST | `/api/auth/forgot-password` | — | Send password reset email |
| POST | `/api/auth/reset-password?token=` | — | Set new password |
| GET | `/api/user/me` | Bearer | Get current user profile |

## Running Tests

```bash
cd server

npm test                # run all 89 tests
npm run test:watch      # watch mode
npm run test:coverage   # with coverage report
```

## Production Checklist

- [ ] Set `NODE_ENV=production` (enables rate limiting, hides error details)
- [ ] Replace JWT secrets with cryptographically random values
- [ ] Swap Mailtrap for a real provider (SendGrid, Resend, AWS SES)
- [ ] Set `CLIENT_URL` to your production domain
- [ ] Use MongoDB Atlas or a managed MongoDB instance
- [ ] Deploy behind HTTPS (refresh cookie `secure` flag requires it)

## License

[MIT](LICENSE)
