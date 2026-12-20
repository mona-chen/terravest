/**
 * Checks the SMTP settings and sends one test email.
 *   Development: npm run email:test -- you@example.com
 *   Production container: node dist/scripts/email-test.js you@example.com
 * It does not touch the database or the outbox.
 */
import 'dotenv/config';
import config from '../config/env';
import { createSmtpTransport, renderEmail } from '../services/email.service';

async function main() {
  const to = process.argv[2];
  if (!to || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) {
    console.error('Usage: email:test <recipient@example.com>');
    process.exit(2);
  }

  const transport = createSmtpTransport();
  if (!transport || !config.smtp) {
    console.error('SMTP is not configured. Set SMTP_HOST (with SMTP_PORT, SMTP_USER, SMTP_PASSWORD) or SMTP_URL.');
    process.exit(1);
  }

  const where = config.smtp.url ? 'SMTP_URL' : `${config.smtp.host}:${config.smtp.port}${config.smtp.secure ? ' (TLS)' : config.smtp.requireTLS ? ' (STARTTLS required)' : ' (encryption not required)'}`;
  console.log(`Connecting to ${where} …`);
  await transport.verify();
  console.log('Connected and signed in.');

  const email = renderEmail({
    subject: 'TerraVest email test',
    paragraphs: [
      'This is a test from the TerraVest portal. If you can read it, email delivery is working.',
      `Links in emails point to ${config.appUrl}.`,
    ],
    action: { label: 'Open the portal', path: '/portal/login' },
    reason: 'You are receiving this because someone ran the email test for the TerraVest portal.',
  });
  const info = await transport.sendMail({ from: config.emailFrom, replyTo: config.emailReplyTo, to, ...email });
  console.log(`Sent from ${config.emailFrom} to ${to}. Server reply: ${info.response}`);
  console.log('If it does not arrive, check spam and make sure the sender domain has SPF and DKIM records for this server.');
}

main().catch(error => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`Email test failed: ${message}`);
  if (/auth|535|534/i.test(message)) console.error('Hint: the mail server rejected SMTP_USER / SMTP_PASSWORD.');
  else if (/ECONNREFUSED|ETIMEDOUT|ENOTFOUND|timeout/i.test(message)) console.error('Hint: check SMTP_HOST and SMTP_PORT, and that this server may connect out on that port.');
  else if (/STARTTLS|TLS|certificate|wrong version/i.test(message)) console.error('Hint: the server did not set up encryption as expected. Try SMTP_SECURE=true with port 465, or SMTP_SECURE=false with port 587. If the server offers no encryption at all, ask your mail provider for the secure port.');
  process.exit(1);
});
