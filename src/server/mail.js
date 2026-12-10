import nodemailer from 'nodemailer';
import { env } from './env.js';

/** Sends a one-time code. Delivery failures are logged, never shown to the caller. */
export async function sendCode(to, subject, code) {
  const { SMTP_URL, MAIL_FROM, NODE_ENV } = env();
  if (!SMTP_URL) {
    // Codes are printed only in development; elsewhere a missing mailer is an error.
    if (NODE_ENV === 'development') console.log(`[dev mail] ${subject} for ${to}: ${code}`);
    else console.error('SMTP_URL is not set, so no email was sent.');
    return;
  }
  try {
    await nodemailer.createTransport(SMTP_URL).sendMail({
      from: MAIL_FROM,
      to,
      subject,
      text: `Your NearbyNow code is ${code}. If you did not ask for it, ignore this email.`,
    });
  } catch (error) {
    console.error(`Could not send "${subject}": ${error.message}`);
  }
}
