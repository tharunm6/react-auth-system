const nodemailer = require('nodemailer');

const createTransport = () =>
  nodemailer.createTransport({
    host: process.env.EMAIL_HOST,
    port: parseInt(process.env.EMAIL_PORT, 10),
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS,
    },
  });

const sendEmail = async ({ to, subject, html }) => {
  const transporter = createTransport();
  await transporter.sendMail({
    from: `"Auth App" <${process.env.EMAIL_FROM}>`,
    to,
    subject,
    html,
  });
};

const sendVerificationEmail = (email, token) => {
  const url = `${process.env.CLIENT_URL}/verify-email?token=${token}`;
  return sendEmail({
    to: email,
    subject: 'Verify your email address',
    html: `
      <div style="font-family:sans-serif;max-width:520px;margin:auto">
        <h2>Welcome! Please verify your email</h2>
        <p>Click the button below within <strong>24 hours</strong> to activate your account.</p>
        <a href="${url}"
           style="display:inline-block;padding:12px 24px;background:#4f46e5;color:#fff;
                  border-radius:6px;text-decoration:none;font-weight:600">
          Verify Email
        </a>
        <p style="margin-top:16px;color:#6b7280;font-size:13px">
          Or copy this link: <a href="${url}">${url}</a>
        </p>
      </div>
    `,
  });
};

const sendPasswordResetEmail = (email, token) => {
  const url = `${process.env.CLIENT_URL}/reset-password?token=${token}`;
  return sendEmail({
    to: email,
    subject: 'Reset your password',
    html: `
      <div style="font-family:sans-serif;max-width:520px;margin:auto">
        <h2>Password reset request</h2>
        <p>Click the button below within <strong>1 hour</strong> to reset your password.
           If you didn't request this, you can ignore this email.</p>
        <a href="${url}"
           style="display:inline-block;padding:12px 24px;background:#4f46e5;color:#fff;
                  border-radius:6px;text-decoration:none;font-weight:600">
          Reset Password
        </a>
        <p style="margin-top:16px;color:#6b7280;font-size:13px">
          Or copy this link: <a href="${url}">${url}</a>
        </p>
      </div>
    `,
  });
};

module.exports = { sendVerificationEmail, sendPasswordResetEmail };
