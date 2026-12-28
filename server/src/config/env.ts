import { z } from 'zod';

const envSchema = z.object({
  PORT: z.string().optional(),
  DATABASE_URL: z.string(),
  JWT_SECRET: z.string().min(32),
  JWT_REFRESH_SECRET: z.string().min(32),
  JWT_ISSUER: z.string().optional(),
  JWT_AUDIENCE: z.string().optional(),
  JWT_ACCESS_EXPIRY: z.string().optional(),
  JWT_REFRESH_EXPIRY: z.string().optional(),
  TRUST_PROXY_HOPS: z.string().regex(/^\d+$/, 'TRUST_PROXY_HOPS must be a whole number').optional(),
  NODE_ENV: z.enum(['development', 'production', 'test']).optional(),
  /** Public address of the site, used for links in emails, e.g. https://invest.example.com */
  APP_URL: z.string().url().optional(),
  ALLOWED_ORIGINS: z.string().optional(),
  /** Mail server, e.g. mail.example.com. Use this or SMTP_URL. */
  SMTP_HOST: z.string().min(1).optional(),
  SMTP_PORT: z.string().regex(/^\d+$/, 'SMTP_PORT must be a number').optional(),
  SMTP_USER: z.string().optional(),
  SMTP_PASSWORD: z.string().optional(),
  /** true = TLS from the start (usually port 465). Default: true on port 465, otherwise STARTTLS. */
  SMTP_SECURE: z.enum(['true', 'false']).optional(),
  /** Only for a trusted internal relay that has no TLS. Default true: never send over an unencrypted connection. */
  SMTP_REQUIRE_TLS: z.enum(['true', 'false']).optional(),
  /** Alternative to the settings above: smtp://user:pass@host:587 or smtps://user:pass@host:465 */
  SMTP_URL: z.string().regex(/^smtps?:\/\//, 'SMTP_URL must start with smtp:// or smtps://').optional(),
  EMAIL_FROM: z.string().min(3).optional(),
  EMAIL_REPLY_TO: z.string().email().optional(),
});

// Docker Compose passes settings that were left out as empty strings: treat those as not set.
const provided = Object.fromEntries(Object.entries(process.env).filter(([, value]) => value?.trim()));
const parse = envSchema.safeParse(provided);

if (!parse.success) {
  throw new Error(`Environment validation failed: ${JSON.stringify(parse.error.issues)}`);
}

const nodeEnv = parse.data.NODE_ENV ?? 'development';
const firstOrigin = parse.data.ALLOWED_ORIGINS?.split(',').map(o => o.trim()).find(Boolean);
const appUrl = (parse.data.APP_URL ?? firstOrigin ?? (nodeEnv === 'production' ? '' : 'http://localhost:5173')).replace(/\/+$/, '');

if (nodeEnv === 'production' && !appUrl) {
  throw new Error('Environment validation failed: set APP_URL (or ALLOWED_ORIGINS) so emails can link back to the site.');
}

if (parse.data.SMTP_URL && parse.data.SMTP_HOST) {
  throw new Error('Environment validation failed: set either SMTP_URL or SMTP_HOST, not both.');
}
if (Boolean(parse.data.SMTP_USER) !== Boolean(parse.data.SMTP_PASSWORD)) {
  throw new Error('Environment validation failed: set SMTP_USER and SMTP_PASSWORD together.');
}

function smtpSettings(): SmtpSettings | undefined {
  const d = parse.data!;
  const timeouts = { connectionTimeout: 15_000, greetingTimeout: 15_000, socketTimeout: 30_000 };
  if (d.SMTP_URL) return { url: d.SMTP_URL, ...timeouts };
  if (!d.SMTP_HOST) return undefined;
  const port = d.SMTP_PORT ? parseInt(d.SMTP_PORT, 10) : 587;
  const secure = d.SMTP_SECURE ? d.SMTP_SECURE === 'true' : port === 465;
  return {
    host: d.SMTP_HOST,
    port,
    secure,
    // On 587/25 the connection is upgraded with STARTTLS; refuse to continue without it.
    requireTLS: !secure && d.SMTP_REQUIRE_TLS !== 'false',
    auth: d.SMTP_USER ? { user: d.SMTP_USER, pass: d.SMTP_PASSWORD! } : undefined,
    ...timeouts,
  };
}

export interface SmtpSettings {
  url?: string;
  host?: string;
  port?: number;
  secure?: boolean;
  requireTLS?: boolean;
  auth?: { user: string; pass: string };
  connectionTimeout: number;
  greetingTimeout: number;
  socketTimeout: number;
}

const config = {
  port: parse.data.PORT ? parseInt(parse.data.PORT, 10) : 3001,
  databaseUrl: parse.data.DATABASE_URL,
  jwtSecret: parse.data.JWT_SECRET,
  jwtRefreshSecret: parse.data.JWT_REFRESH_SECRET,
  jwtIssuer: parse.data.JWT_ISSUER ?? 'terravest',
  jwtAudience: parse.data.JWT_AUDIENCE ?? 'terravest-api',
  jwtAccessExpiry: parse.data.JWT_ACCESS_EXPIRY ?? '15m',
  jwtRefreshExpiry: parse.data.JWT_REFRESH_EXPIRY ?? '7d',
  nodeEnv,
  appUrl,
  smtp: smtpSettings(),
  emailFrom: parse.data.EMAIL_FROM ?? 'TerraVest <no-reply@localhost>',
  emailReplyTo: parse.data.EMAIL_REPLY_TO,
};

export default config;
export { envSchema };
