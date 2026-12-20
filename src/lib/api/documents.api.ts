import { apiClient } from './client';

export interface PortalDocument {
  id: string;
  name: string;
  category: string;
  type: 'PDF' | 'EXCEL' | 'DOC' | 'IMAGE';
  fileType: string;
  size: string;
  sizeBytes: number | null;
  mimeType: string | null;
  url: string;
  hasFile: boolean;
  accessLevel: string;
  downloads: number;
  createdAt: string;
  companyId: string | null;
  investorId: string | null;
  company: { name: string } | null;
}

export interface AdminDocument extends PortalDocument {
  investor: { email: string; user: { name: string | null } } | null;
  uploadedBy: { name: string | null; email: string };
}

export const ACCEPTED_DOCUMENT_TYPES = '.pdf,.png,.jpg,.jpeg,.doc,.docx,.xls,.xlsx,.csv';
export const MAX_DOCUMENT_MB = 20;

function filenameFrom(disposition: string | undefined, fallback: string) {
  const star = disposition?.match(/filename\*=UTF-8''([^;]+)/i);
  if (star) return decodeURIComponent(star[1]);
  const plain = disposition?.match(/filename="([^"]+)"/i);
  return plain ? plain[1] : fallback;
}

/**
 * Downloads a stored document with the signed-in user's token and saves it.
 * Older documents that only have an external link are opened in a new tab.
 */
export async function downloadDocument(path: string, fallbackName: string) {
  const response = await apiClient.raw.get(path, { responseType: 'blob' });
  const blob = response.data as Blob;
  if (blob.type.includes('application/json')) {
    const body = JSON.parse(await blob.text());
    const external: unknown = body?.data?.externalUrl;
    if (typeof external !== 'string' || !/^https?:\/\//i.test(external)) throw new Error('This document has no downloadable file.');
    window.open(external, '_blank', 'noopener,noreferrer');
    return;
  }
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filenameFrom(response.headers['content-disposition'], fallbackName);
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

const MIME_BY_EXTENSION: Record<string, string> = {
  pdf: 'application/pdf',
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  doc: 'application/msword',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  xls: 'application/vnd.ms-excel',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  csv: 'text/csv',
};

export const mimeTypeFor = (file: File) =>
  MIME_BY_EXTENSION[file.name.split('.').pop()?.toLowerCase() ?? ''] ?? file.type ?? 'application/octet-stream';

export const documentsApi = {
  investorList: () => apiClient.get<PortalDocument[]>('/portal/documents'),
  investorDownload: (doc: Pick<PortalDocument, 'id' | 'name'>) => downloadDocument(`/portal/documents/${doc.id}/download`, doc.name),
  adminList: () => apiClient.get<AdminDocument[]>('/admin/documents'),
  adminDownload: (doc: Pick<PortalDocument, 'id' | 'name'>) => downloadDocument(`/admin/documents/${doc.id}/download`, doc.name),
  adminDelete: (id: string) => apiClient.delete(`/admin/documents/${id}`),
  adminUpload: (file: File, meta: { name: string; category: string; accessLevel: 'INVESTORS' | 'ADMIN'; investorId?: string; companyId?: string }) =>
    apiClient.post<AdminDocument>('/admin/documents', file, {
      params: Object.fromEntries(Object.entries(meta).filter(([, v]) => v)),
      headers: { 'Content-Type': mimeTypeFor(file) },
      timeout: 120_000,
    }),
};
