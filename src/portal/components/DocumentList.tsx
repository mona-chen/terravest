import { useState } from 'react';
import { Download, FileText } from 'lucide-react';
import { documentsApi, type PortalDocument } from '@/lib/api/documents.api';
import { formatDate } from './admin/format';

/** A compact list of the investor's documents with working downloads. */
export default function DocumentList({ documents, empty = 'No documents yet.', showCompany = false }: {
  documents: PortalDocument[];
  empty?: string;
  showCompany?: boolean;
}) {
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState('');

  const download = async (doc: PortalDocument) => {
    setBusy(doc.id);
    setError('');
    try {
      await documentsApi.investorDownload(doc);
    } catch {
      setError(`“${doc.name}” could not be downloaded. Try again, or message the team.`);
    } finally {
      setBusy(null);
    }
  };

  if (documents.length === 0) return <p className="text-sm text-white/40">{empty}</p>;

  return (
    <div>
      {error && <p role="alert" className="mb-3 text-sm text-red-300">{error}</p>}
      <ul className="divide-y divide-[#2A2A2A]">
        {documents.map(doc => (
          <li key={doc.id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
            <div className="w-9 h-9 rounded-lg bg-[#8FB8A3]/10 flex items-center justify-center shrink-0">
              <FileText className="w-4 h-4 text-[#8FB8A3]" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm text-white truncate">{doc.name}</p>
              <p className="text-xs text-white/40">
                {doc.category} · {formatDate(doc.createdAt)}{showCompany && doc.company ? ` · ${doc.company.name}` : ''}
              </p>
            </div>
            <button
              onClick={() => download(doc)}
              disabled={busy === doc.id}
              aria-label={`Download ${doc.name}`}
              className="p-2 rounded-lg text-white/50 hover:text-white hover:bg-[#2A2A2A] disabled:opacity-50 transition-colors"
            >
              <Download className={`w-4 h-4 ${busy === doc.id ? 'animate-pulse' : ''}`} />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
