import { createHash } from 'crypto';
import { Request, Response } from 'express';
import { Prisma } from '@prisma/client';
import { z } from 'zod';
import prisma from '../config/database';
import { recordAudit } from '../lib/audit';
import { fail, ok, validationMessage } from '../lib/http';
import { investorUserId, notifyApprovedInvestors, notifyUsers } from '../services/notification.service';

export const MAX_DOCUMENT_BYTES = 20 * 1024 * 1024;

type FileKind = { fileType: 'PDF' | 'IMAGE' | 'DOC' | 'EXCEL'; matches: (b: Buffer) => boolean };

const startsWith = (b: Buffer, bytes: number[]) => bytes.every((v, i) => b[i] === v);
const isZip = (b: Buffer) => startsWith(b, [0x50, 0x4b, 0x03, 0x04]);
const isOle = (b: Buffer) => startsWith(b, [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]);
const isText = (b: Buffer) => !b.subarray(0, 8192).includes(0);

// Accepted uploads. The declared type must match the file's own signature bytes.
const ALLOWED: Record<string, FileKind> = {
  'application/pdf': { fileType: 'PDF', matches: b => startsWith(b, [0x25, 0x50, 0x44, 0x46]) },
  'image/png': { fileType: 'IMAGE', matches: b => startsWith(b, [0x89, 0x50, 0x4e, 0x47]) },
  'image/jpeg': { fileType: 'IMAGE', matches: b => startsWith(b, [0xff, 0xd8, 0xff]) },
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': { fileType: 'DOC', matches: isZip },
  'application/msword': { fileType: 'DOC', matches: isOle },
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': { fileType: 'EXCEL', matches: isZip },
  'application/vnd.ms-excel': { fileType: 'EXCEL', matches: isOle },
  'text/csv': { fileType: 'EXCEL', matches: isText },
};
export const ALLOWED_DOCUMENT_TYPES = Object.keys(ALLOWED);

const formatSize = (bytes: number) =>
  bytes >= 1024 * 1024 ? `${(bytes / (1024 * 1024)).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;

/** Documents an investor may see: shared ones, and ones addressed to them. Never admin-only ones. */
export function investorDocumentWhere(userId: string): Prisma.DocumentWhereInput {
  return {
    accessLevel: { not: 'ADMIN' },
    OR: [{ investorId: null }, { investor: { userId } }],
  };
}

export const documentListSelect = {
  id: true, name: true, category: true, fileType: true, size: true, sizeBytes: true, mimeType: true, url: true,
  accessLevel: true, downloads: true, starred: true, createdAt: true, companyId: true, investorId: true,
  company: { select: { name: true } },
  blob: { select: { documentId: true } },
} satisfies Prisma.DocumentSelect;

type DocumentListRow = Prisma.DocumentGetPayload<{ select: typeof documentListSelect }>;

export function mapDocument({ blob, ...doc }: DocumentListRow) {
  const hasFile = !!blob;
  return { ...doc, type: doc.fileType, hasFile, url: hasFile ? '' : doc.url };
}

// ---------- Investor ----------

export async function investorListDocuments(req: Request, res: Response) {
  const docs = await prisma.document.findMany({ where: investorDocumentWhere(req.user!.userId), select: documentListSelect, orderBy: { createdAt: 'desc' } });
  return ok(res, docs.map(mapDocument));
}

export async function investorDownloadDocument(req: Request, res: Response) {
  const doc = await prisma.document.findFirst({ where: { id: req.params.id, ...investorDocumentWhere(req.user!.userId) }, select: { id: true } });
  if (!doc) return fail(res, 404, 'NOT_FOUND', 'Document not found');
  return sendDocument(req, res, doc.id);
}

// ---------- Admin ----------

const uploadQuerySchema = z.object({
  name: z.string().trim().min(2).max(200),
  category: z.string().trim().min(2).max(60).default('General'),
  accessLevel: z.enum(['INVESTORS', 'ADMIN']).default('INVESTORS'),
  investorId: z.string().uuid().optional(),
  companyId: z.string().uuid().optional(),
});

export async function adminListDocuments(_req: Request, res: Response) {
  const docs = await prisma.document.findMany({
    select: { ...documentListSelect, investor: { select: { email: true, user: { select: { name: true } } } }, uploadedBy: { select: { name: true, email: true } } },
    orderBy: { createdAt: 'desc' },
  });
  return ok(res, docs.map(d => ({ ...mapDocument(d), investor: d.investor, uploadedBy: d.uploadedBy })));
}

export async function adminDownloadDocument(req: Request, res: Response) {
  return sendDocument(req, res, req.params.id);
}

/** Body is the raw file; metadata comes in the query string. */
export async function adminUploadDocument(req: Request, res: Response) {
  const parsed = uploadQuerySchema.safeParse(req.query);
  if (!parsed.success) return fail(res, 400, 'VALIDATION_ERROR', validationMessage(parsed.error));
  const mimeType = String(req.headers['content-type'] ?? '').split(';')[0].trim().toLowerCase();
  const kind = ALLOWED[mimeType];
  if (!kind) return fail(res, 415, 'UNSUPPORTED_TYPE', 'Upload a PDF, Word, Excel, CSV, PNG or JPEG file');
  const content = req.body;
  if (!Buffer.isBuffer(content) || content.length === 0) return fail(res, 400, 'VALIDATION_ERROR', 'The file is empty');
  if (!kind.matches(content)) return fail(res, 415, 'UNSUPPORTED_TYPE', 'The file content does not match its type');

  const { name, category, accessLevel, investorId, companyId } = parsed.data;
  if (investorId && !(await prisma.investor.findUnique({ where: { id: investorId }, select: { id: true } }))) return fail(res, 404, 'NOT_FOUND', 'Investor not found');
  if (companyId && !(await prisma.company.findUnique({ where: { id: companyId }, select: { id: true } }))) return fail(res, 404, 'NOT_FOUND', 'Company not found');

  const created = await prisma.$transaction(async tx => {
    const doc = await tx.document.create({
      data: {
        name, category, accessLevel, investorId: investorId ?? null, companyId: companyId ?? null,
        fileType: kind.fileType, mimeType, sizeBytes: content.length, size: formatSize(content.length),
        sha256: createHash('sha256').update(content).digest('hex'), uploadedById: req.user!.userId,
        blob: { create: { content } },
      },
      select: documentListSelect,
    });
    await recordAudit(tx, { actorId: req.user!.userId, action: 'document.upload', entityType: 'Document', entityId: doc.id, details: { name, accessLevel, investorId: investorId ?? null, sizeBytes: content.length } });
    const notice = { title: 'New document available', message: name, link: '/portal/documents' };
    if (accessLevel !== 'ADMIN') {
      if (investorId) {
        const userId = await investorUserId(tx, investorId);
        if (userId) await notifyUsers(tx, [userId], notice);
      } else {
        await notifyApprovedInvestors(tx, notice);
      }
    }
    return doc;
  });
  return ok(res, mapDocument(created), 201);
}

export async function adminDeleteDocument(req: Request, res: Response) {
  const doc = await prisma.document.findUnique({ where: { id: req.params.id }, select: { id: true, name: true } });
  if (!doc) return fail(res, 404, 'NOT_FOUND', 'Document not found');
  await prisma.$transaction(async tx => {
    await tx.document.delete({ where: { id: doc.id } });
    await recordAudit(tx, { actorId: req.user!.userId, action: 'document.delete', entityType: 'Document', entityId: doc.id, details: { name: doc.name } });
  });
  return res.status(204).send();
}

// ---------- Shared ----------

async function sendDocument(req: Request, res: Response, id: string) {
  const doc = await prisma.document.findUnique({ where: { id }, select: { id: true, name: true, mimeType: true, url: true, fileType: true, blob: true } });
  if (!doc) return fail(res, 404, 'NOT_FOUND', 'Document not found');
  if (!doc.blob) {
    // Older records point at an external URL instead of a stored file.
    // Only absolute web links are handed to the browser; anything else is treated as missing.
    if (doc.url && /^https?:\/\//i.test(doc.url)) return ok(res, { externalUrl: doc.url });
    return fail(res, 404, 'NOT_FOUND', 'This document has no file');
  }
  await prisma.$transaction([
    prisma.document.update({ where: { id: doc.id }, data: { downloads: { increment: 1 } } }),
    prisma.auditLog.create({ data: { actorId: req.user!.userId, action: 'document.download', entityType: 'Document', entityId: doc.id, details: {} } }),
  ]);
  const extension = { 'application/pdf': '.pdf', 'image/png': '.png', 'image/jpeg': '.jpg', 'text/csv': '.csv' }[doc.mimeType ?? ''] ?? '';
  const filename = /\.[a-z0-9]{2,5}$/i.test(doc.name) ? doc.name : `${doc.name}${extension}`;
  res.setHeader('Content-Type', doc.mimeType ?? 'application/octet-stream');
  res.setHeader('Content-Length', String(doc.blob.content.length));
  res.setHeader('Content-Disposition', `attachment; filename="${filename.replace(/[^\x20-\x7e]|"/g, '_')}"; filename*=UTF-8''${encodeURIComponent(filename)}`);
  res.setHeader('Cache-Control', 'private, no-store');
  return res.status(200).end(doc.blob.content);
}
