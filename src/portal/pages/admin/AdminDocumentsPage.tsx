import { useEffect, useMemo, useRef, useState } from 'react';
import { Download, FileText, Lock, Search, Trash2, Upload, Users, User } from 'lucide-react';
import { adminApi, type AdminCompany, type AdminUser } from '@/lib/api/admin.api';
import { ACCEPTED_DOCUMENT_TYPES, MAX_DOCUMENT_MB, documentsApi, type AdminDocument } from '@/lib/api/documents.api';
import { Alert, Button, Card, EmptyState, Field, Modal, PageHeader, Spinner } from '../../components/admin/ui';
import { formatDate, getErrorMessage, inputClass } from '../../components/admin/format';

const CATEGORIES = ['General', 'Report', 'Statement', 'Tax', 'K-1', 'Legal', 'Subscription', 'Capital call'];

type Audience = 'ALL' | 'INVESTOR' | 'ADMIN';

function audienceOf(doc: AdminDocument): { label: string; Icon: typeof Users } {
  if (doc.accessLevel === 'ADMIN') return { label: 'Admins only', Icon: Lock };
  if (doc.investor) return { label: doc.investor.user?.name || doc.investor.email, Icon: User };
  return { label: 'All investors', Icon: Users };
}

export default function AdminDocumentsPage() {
  const [documents, setDocuments] = useState<AdminDocument[]>([]);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [companies, setCompanies] = useState<AdminCompany[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [query, setQuery] = useState('');
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    Promise.all([documentsApi.adminList(), adminApi.getUsers(), adminApi.getCompanies()])
      .then(([docs, us, cs]) => { setDocuments(docs); setUsers(us); setCompanies(cs); })
      .catch(cause => setError(getErrorMessage(cause, 'Could not load documents.')))
      .finally(() => setLoading(false));
  }, []);

  const investors = useMemo(
    () => users.filter(u => u.role === 'INVESTOR' && u.investors?.[0]).map(u => ({ id: u.investors[0].id, label: `${u.name || u.email} (${u.email})` })),
    [users]
  );

  const filtered = documents.filter(d =>
    `${d.name} ${d.category} ${d.investor?.email ?? ''} ${d.company?.name ?? ''}`.toLowerCase().includes(query.toLowerCase())
  );

  const download = async (doc: AdminDocument) => {
    setError('');
    try { await documentsApi.adminDownload(doc); } catch (cause) { setError(getErrorMessage(cause, 'Download failed.')); }
  };

  const remove = async (doc: AdminDocument) => {
    if (!window.confirm(`Delete “${doc.name}”? Investors will lose access to it. This cannot be undone.`)) return;
    setError('');
    try {
      await documentsApi.adminDelete(doc.id);
      setDocuments(prev => prev.filter(d => d.id !== doc.id));
      setNotice(`“${doc.name}” deleted.`);
    } catch (cause) {
      setError(getErrorMessage(cause));
    }
  };

  if (loading) return <Spinner />;

  return (
    <div className="space-y-6 animate-fadeIn">
      <PageHeader
        title="Documents"
        description="Upload reports, statements and tax forms. Files are stored privately and only downloadable by the investors you share them with."
        actions={<Button onClick={() => setUploading(true)}><Upload className="w-4 h-4" /> Upload document</Button>}
      />
      {error && <Alert>{error}</Alert>}
      {notice && <Alert tone="success">{notice}</Alert>}

      <Card className="p-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30" />
          <input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search by name, category, investor or company" aria-label="Search documents" className={`${inputClass} pl-9`} />
        </div>
      </Card>

      <Card className="overflow-x-auto">
        {filtered.length === 0 ? (
          <EmptyState title={documents.length === 0 ? 'No documents yet' : 'No documents match'} description={documents.length === 0 ? 'Upload the first report or statement.' : undefined} />
        ) : (
          <table className="w-full text-sm text-left">
            <thead className="text-white/50 border-b border-[#2A2A2A]">
              <tr><th className="p-4 font-normal">Document</th><th className="p-4 font-normal">Shared with</th><th className="p-4 font-normal">Uploaded</th><th className="p-4 font-normal">Downloads</th><th className="p-4"><span className="sr-only">Actions</span></th></tr>
            </thead>
            <tbody>
              {filtered.map(doc => {
                const { label, Icon } = audienceOf(doc);
                return (
                  <tr key={doc.id} className="border-b border-[#2A2A2A] last:border-0">
                    <td className="p-4">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-lg bg-[#8FB8A3]/10 flex items-center justify-center shrink-0"><FileText className="w-4 h-4 text-[#8FB8A3]" /></div>
                        <div className="min-w-0">
                          <p className="text-white truncate">{doc.name}</p>
                          <p className="text-xs text-white/40">{doc.category} · {doc.type} · {doc.size}{doc.company ? ` · ${doc.company.name}` : ''}{!doc.hasFile && doc.url ? ' · external link' : ''}</p>
                        </div>
                      </div>
                    </td>
                    <td className="p-4 text-white/70"><span className="inline-flex items-center gap-1.5"><Icon className="w-3.5 h-3.5 text-white/40" /> {label}</span></td>
                    <td className="p-4 text-white/60 whitespace-nowrap">{formatDate(doc.createdAt)}<span className="block text-xs text-white/40">{doc.uploadedBy?.name || doc.uploadedBy?.email}</span></td>
                    <td className="p-4 text-white/60">{doc.downloads}</td>
                    <td className="p-4">
                      <div className="flex justify-end gap-1">
                        <Button size="sm" variant="ghost" onClick={() => download(doc)} aria-label={`Download ${doc.name}`} title="Download"><Download className="w-4 h-4" /></Button>
                        <Button size="sm" variant="ghost" onClick={() => remove(doc)} aria-label={`Delete ${doc.name}`} title="Delete"><Trash2 className="w-4 h-4" /></Button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </Card>

      {uploading && (
        <UploadModal
          investors={investors}
          companies={companies}
          onClose={() => setUploading(false)}
          onUploaded={doc => {
            setUploading(false);
            setDocuments(prev => [doc, ...prev]);
            setNotice(doc.accessLevel === 'ADMIN' ? `“${doc.name}” uploaded for admins.` : `“${doc.name}” shared. Recipients have been notified.`);
          }}
        />
      )}
    </div>
  );
}

function UploadModal({ investors, companies, onClose, onUploaded }: {
  investors: { id: string; label: string }[];
  companies: AdminCompany[];
  onClose: () => void;
  onUploaded: (doc: AdminDocument) => void;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [form, setForm] = useState({ name: '', category: 'Report', audience: 'ALL' as Audience, investorId: '', companyId: '' });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const pick = (f: File | undefined) => {
    setError('');
    if (!f) return;
    if (f.size > MAX_DOCUMENT_MB * 1024 * 1024) { setError(`Files can be at most ${MAX_DOCUMENT_MB} MB.`); return; }
    setFile(f);
    if (!form.name) setForm(prev => ({ ...prev, name: f.name.replace(/\.[^.]+$/, '') }));
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!file) { setError('Choose a file to upload.'); return; }
    if (form.audience === 'INVESTOR' && !form.investorId) { setError('Choose the investor to share with.'); return; }
    setSaving(true);
    setError('');
    try {
      const doc = await documentsApi.adminUpload(file, {
        name: form.name.trim(),
        category: form.category,
        accessLevel: form.audience === 'ADMIN' ? 'ADMIN' : 'INVESTORS',
        investorId: form.audience === 'INVESTOR' ? form.investorId : undefined,
        companyId: form.companyId || undefined,
      });
      const investor = investors.find(i => i.id === form.investorId);
      onUploaded({ ...doc, investor: form.audience === 'INVESTOR' && investor ? { email: investor.label, user: { name: investor.label } } : null, uploadedBy: { name: 'You', email: '' } });
    } catch (cause) {
      setError(getErrorMessage(cause, 'Upload failed.'));
      setSaving(false);
    }
  };

  return (
    <Modal title="Upload document" onClose={onClose} wide>
      <form onSubmit={submit} className="space-y-4">
        {error && <Alert>{error}</Alert>}
        <div
          onClick={() => fileRef.current?.click()}
          onDragOver={e => e.preventDefault()}
          onDrop={e => { e.preventDefault(); pick(e.dataTransfer.files?.[0]); }}
          className="border-2 border-dashed border-[#2A2A2A] hover:border-[#8FB8A3]/50 rounded-xl p-6 text-center cursor-pointer transition-colors"
        >
          <Upload className="w-6 h-6 text-white/40 mx-auto mb-2" />
          {file ? (
            <p className="text-white">{file.name} <span className="text-white/40">· {(file.size / 1024 / 1024).toFixed(2)} MB</span></p>
          ) : (
            <p className="text-white/60">Drop a file here or click to choose</p>
          )}
          <p className="text-xs text-white/40 mt-1">PDF, Word, Excel, CSV, PNG or JPEG · up to {MAX_DOCUMENT_MB} MB</p>
          <input ref={fileRef} type="file" accept={ACCEPTED_DOCUMENT_TYPES} className="hidden" onChange={e => pick(e.target.files?.[0])} />
        </div>
        <div className="grid sm:grid-cols-2 gap-4">
          <Field label="Name" className="sm:col-span-2"><input required minLength={2} maxLength={200} value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} className={inputClass} /></Field>
          <Field label="Category">
            <select value={form.category} onChange={e => setForm({ ...form, category: e.target.value })} className={inputClass}>
              {CATEGORIES.map(c => <option key={c}>{c}</option>)}
            </select>
          </Field>
          <Field label="Company" hint="Optional. Shows on the company page.">
            <select value={form.companyId} onChange={e => setForm({ ...form, companyId: e.target.value })} className={inputClass}>
              <option value="">None</option>
              {companies.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </Field>
        </div>
        <fieldset className="space-y-2">
          <legend className="text-sm text-white/60 mb-1.5">Share with</legend>
          {([['ALL', 'All approved investors'], ['INVESTOR', 'One investor'], ['ADMIN', 'Admins only (internal)']] as const).map(([value, text]) => (
            <label key={value} className="flex items-center gap-2 text-sm text-white/80">
              <input type="radio" name="audience" checked={form.audience === value} onChange={() => setForm({ ...form, audience: value })} className="accent-[#8FB8A3]" /> {text}
            </label>
          ))}
          {form.audience === 'INVESTOR' && (
            <select required value={form.investorId} onChange={e => setForm({ ...form, investorId: e.target.value })} className={inputClass} aria-label="Investor">
              <option value="">Select investor</option>
              {investors.map(i => <option key={i.id} value={i.id}>{i.label}</option>)}
            </select>
          )}
        </fieldset>
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" disabled={saving || !file}>{saving ? 'Uploading…' : 'Upload'}</Button>
        </div>
      </form>
    </Modal>
  );
}
