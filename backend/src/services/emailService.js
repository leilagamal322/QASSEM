const nodemailer = require('nodemailer');
const logger = require('../utils/logger');

const HOURS_48 = 48 * 60 * 60 * 1000;

function getTransport() {
  if (process.env.EMAIL_TRANSPORT === 'skip') {
    return null;
  }
  if (!process.env.SMTP_HOST) {
    return null;
  }
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: parseInt(process.env.SMTP_PORT, 10) || 587,
    secure: process.env.SMTP_SECURE === 'true',
    auth: process.env.SMTP_USER
      ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS || '' }
      : undefined
  });
}

/**
 * @param {string} to
 * @param {string} plainToken - raw verification token (only used in email body)
 */
async function sendVerificationEmail(to, plainToken) {
  const from = process.env.EMAIL_FROM || 'noreply@localhost';
  const baseUrl = (process.env.APP_PUBLIC_URL || 'http://localhost:3000').replace(/\/$/, '');
  const verifyUrl = `${baseUrl}/api/v1/auth/verify-email?token=${encodeURIComponent(plainToken)}`;

  const subject = 'Verify your email';
  const text = `Verify your account by opening:\n${verifyUrl}\n\nThis link expires in 48 hours.`;
  const html = `<p>Verify your account by clicking <a href="${verifyUrl}">this link</a>.</p><p>This link expires in 48 hours.</p>`;

  const transport = getTransport();
  if (!transport) {
    logger.info(`[email skipped] To: ${to} — verify URL: ${verifyUrl}`);
    return;
  }

  await transport.sendMail({ from, to, subject, text, html });
}

module.exports = {
  sendVerificationEmail,
  HOURS_48
};
