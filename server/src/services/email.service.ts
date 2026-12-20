import nodemailer, { type Transporter } from 'nodemailer';
import { Prisma } from '@prisma/client';
import prisma from '../config/database';
import config from '../config/env';
import logger from '../utils/logger';

type Client = Prisma.TransactionClient | typeof prisma;

export interface EmailContent {
  subject: string;
  /** Short heading shown at the top of the email. Defaults to the subject. */
  heading?: string;
  /** Plain paragraphs. Never put secrets or full message bodies here. */
  paragraphs: string[];
  action?: { label: string; path: string };
  /** Shown under the action, e.g. how long a link lasts. */
  footnote?: string;
  /** Why this person got the email. */
  reason?: string;
}

const escapeHtml = (value: string) =>
  value.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));

/** Absolute link into the site. Paths only, so an email can never point anywhere else. */
export function appLink(path: string) {
  const safePath = path.startsWith('/') ? path : `/${path}`;
  return `${config.appUrl}${safePath}`;
}

export function renderEmail(content: EmailContent) {
  const heading = content.heading ?? content.subject;
  const actionUrl = content.action ? appLink(content.action.path) : null;
  const reason = content.reason ?? 'You are receiving this because you have a TerraVest portal account.';

  const text = [
    heading,
    '',
    ...content.paragraphs.flatMap(p => [p, '']),
    ...(content.action && actionUrl ? [`${content.action.label}: ${actionUrl}`, ''] : []),
    ...(content.footnote ? [content.footnote, ''] : []),
    '—',
    reason,
  ].join('\n');

  const html = `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(content.subject)}</title></head>
<body style="margin:0;padding:0;background:#f4f4f2;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#1a1a1a">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f4f2;padding:32px 16px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:12px;overflow:hidden">
<tr><td style="background:#141414;padding:20px 32px;color:#ffffff;font-size:18px;font-weight:600;letter-spacing:.2px">Terra<span style="color:#8FB8A3">Vest</span></td></tr>
<tr><td style="padding:32px">
<h1 style="margin:0 0 16px;font-size:20px;line-height:1.3;color:#141414">${escapeHtml(heading)}</h1>
${content.paragraphs.map(p => `<p style="margin:0 0 14px;font-size:15px;line-height:1.6;color:#333333">${escapeHtml(p)}</p>`).join('\n')}
${actionUrl && content.action ? `<p style="margin:24px 0 8px"><a href="${escapeHtml(actionUrl)}" style="display:inline-block;background:#8FB8A3;color:#0A0A0A;text-decoration:none;font-weight:600;font-size:15px;padding:12px 22px;border-radius:8px">${escapeHtml(content.action.label)}</a></p>
<p style="margin:0 0 14px;font-size:12px;line-height:1.5;color:#777777">If the button does not work, copy this address into your browser:<br><span style="word-break:break-all">${escapeHtml(actionUrl)}</span></p>` : ''}
${content.footnote ? `<p style="margin:16px 0 0;font-size:13px;line-height:1.5;color:#666666">${escapeHtml(content.footnote)}</p>` : ''}
</td></tr>
<tr><td style="padding:20px 32px;border-top:1px solid #eeeeee;font-size:12px;line-height:1.5;color:#888888">${escapeHtml(reason)}</td></tr>
</table></td></tr></table></body></html>`;

  return { subject: content.subject, text, html };
}

/**
 * Queues an email. Pass the transaction client so the email exists only if the
 * change it describes commits. Delivery happens in the outbox worker.
 */
export async function queueEmail(client: Client, to: string | string[], content: EmailContent) {
  const recipients = [...new Set((Array.isArray(to) ? to : [to]).map(r => r.trim().toLowerCase()).filter(Boolean))];
  if (recipients.length === 0) return;
  const rendered = renderEmail(content);
  await client.emailOutbox.createMany({ data: recipients.map(r => ({ to: r, ...rendered })) });
}

// ---------------------------------------------------------------------------
// Delivery
// ---------------------------------------------------------------------------

/** Minutes to wait before each retry. After the last one the email is marked FAILED. */
const RETRY_DELAYS_MINUTES = [1, 5, 30, 120, 360];
const BATCH_SIZE = 20;
const STALE_SENDING_MINUTES = 10;

let transporter: Transporter | null = null;

export function createSmtpTransport(): Transporter | null {
  const smtp = config.smtp;
  if (!smtp) return null;
  const { url, ...options } = smtp;
  return url ? nodemailer.createTransport(url, options) : nodemailer.createTransport(options);
}

function getTransporter(): Transporter | null {
  transporter ??= createSmtpTransport();
  return transporter;
}

export function emailDeliveryConfigured() {
  return Boolean(config.smtp);
}

interface ClaimedEmail { id: string; to: string; subject: string; text: string; html: string; attempts: number }

/**
 * Sends due emails once. Safe to run on several instances at the same time:
 * rows are claimed with FOR UPDATE SKIP LOCKED.
 */
export async function processOutbox(send?: (email: ClaimedEmail) => Promise<void>) {
  const deliver = send ?? defaultSender();
  if (!deliver) return { sent: 0, failed: 0 };

  // Prisma stores timestamps as UTC without a zone, so compare against UTC
  // whatever the database session's time zone is.
  // Emails stuck in SENDING (the process died mid-send) go back in the queue.
  await prisma.$executeRaw`UPDATE "EmailOutbox" SET "status" = 'PENDING'
    WHERE "status" = 'SENDING' AND "nextAttemptAt" < (NOW() AT TIME ZONE 'UTC') - (${STALE_SENDING_MINUTES} * INTERVAL '1 minute')`;

  const claimed = await prisma.$queryRaw<ClaimedEmail[]>`
    UPDATE "EmailOutbox" SET "status" = 'SENDING', "nextAttemptAt" = (NOW() AT TIME ZONE 'UTC')
    WHERE "id" IN (
      SELECT "id" FROM "EmailOutbox"
      WHERE "status" = 'PENDING' AND "nextAttemptAt" <= (NOW() AT TIME ZONE 'UTC')
      ORDER BY "createdAt" LIMIT ${BATCH_SIZE}
      FOR UPDATE SKIP LOCKED
    )
    RETURNING "id", "to", "subject", "text", "html", "attempts"`;

  let sent = 0;
  let failed = 0;
  for (const email of claimed) {
    try {
      await deliver(email);
      await prisma.emailOutbox.update({ where: { id: email.id }, data: { status: 'SENT', sentAt: new Date(), attempts: { increment: 1 }, lastError: null } });
      sent += 1;
    } catch (error) {
      const attempts = email.attempts + 1;
      const delay = RETRY_DELAYS_MINUTES[attempts - 1];
      const message = error instanceof Error ? error.message : String(error);
      await prisma.emailOutbox.update({
        where: { id: email.id },
        data: {
          attempts,
          lastError: message.slice(0, 1000),
          status: delay === undefined ? 'FAILED' : 'PENDING',
          nextAttemptAt: new Date(Date.now() + (delay ?? 0) * 60_000),
        },
      });
      failed += 1;
      logger.warn('Email delivery failed', { emailId: email.id, attempts, giveUp: delay === undefined, error: message });
    }
  }
  return { sent, failed };
}

function defaultSender(): ((email: ClaimedEmail) => Promise<void>) | null {
  const smtp = getTransporter();
  if (smtp) {
    return async email => {
      await smtp.sendMail({
        from: config.emailFrom,
        replyTo: config.emailReplyTo,
        to: email.to,
        subject: email.subject,
        text: email.text,
        html: email.html,
      });
    };
  }
  if (config.nodeEnv === 'production') return null; // Keep emails queued until SMTP is configured.
  return async email => {
    logger.info('Email (development: not sent, SMTP is not configured)', { to: email.to, subject: email.subject, text: email.text });
  };
}

let timer: NodeJS.Timeout | null = null;

export function startEmailWorker(intervalMs = 10_000) {
  if (timer) return;
  if (!emailDeliveryConfigured()) {
    if (config.nodeEnv === 'production') {
      logger.error('SMTP is not configured: emails are being queued but not delivered.');
    } else {
      logger.info('SMTP is not configured: emails will be written to the log instead of sent.');
    }
  }
  let running = false;
  timer = setInterval(() => {
    if (running) return;
    running = true;
    processOutbox()
      .catch(error => logger.error('Email worker error', { error: error instanceof Error ? error.message : String(error) }))
      .finally(() => { running = false; });
  }, intervalMs);
  timer.unref();
}

export function stopEmailWorker() {
  if (timer) clearInterval(timer);
  timer = null;
}
