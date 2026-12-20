import { Response } from 'express';
import { Prisma } from '@prisma/client';
import { z } from 'zod';

export function fail(res: Response, status: number, code: string, message: string) {
  return res.status(status).json({ success: false, error: { code, message } });
}

export function ok<T>(res: Response, data: T, status = 200) {
  return res.status(status).json({ success: true, data });
}

/** A positive money amount with at most two decimals. */
export const moneySchema = z
  .number()
  .finite()
  .positive()
  .max(1_000_000_000_000)
  .refine(v => Math.abs(v * 100 - Math.round(v * 100)) < 1e-6, 'Use at most two decimal places');

export const toNumber = (value: Prisma.Decimal | number | null | undefined) => (value == null ? null : Number(value));

export function validationMessage(error: z.ZodError) {
  const issue = error.issues[0];
  if (!issue) return 'Invalid request';
  const field = issue.path.join('.');
  return field ? `${field}: ${issue.message}` : issue.message;
}

export function isUniqueViolation(error: unknown) {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002';
}
