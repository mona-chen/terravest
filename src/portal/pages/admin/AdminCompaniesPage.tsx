import { useEffect, useMemo, useState } from 'react';
import { Plus, Search, Pencil, LineChart, Trash2 } from 'lucide-react';
import { adminApi, type AdminCompany, type CompanyInput, type Valuation } from '@/lib/api/admin.api';
import { Alert, Button, Card, EmptyState, Field, Modal, PageHeader, Spinner } from '../../components/admin/ui';
import { formatDate, formatMoney, getErrorMessage, inputClass } from '../../components/admin/format';

type CompanyForm = { name: string; sector: string; description: string; founded: string; headquarters: string; website: string; valuation: string; revenue: string; employees: string };
const emptyCompany: CompanyForm = { name: '', sector: '', description: '', founded: '', headquarters: '', website: '', valuation: '0', revenue: '0', employees: '0' };

export default function AdminCompaniesPage() {
  const [companies, setCompanies] = useState<AdminCompany[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [query, setQuery] = useState('');
  const [editing, setEditing] = useState<AdminCompany | 'new' | null>(null);
  const [form, setForm] = useState<CompanyForm>(emptyCompany);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [valuing, setValuing] = useState<AdminCompany | null>(null);

  useEffect(() => {
    adminApi.getCompanies()
      .then(setCompanies)
      .catch(cause => setError(getErrorMessage(cause, 'Could not load companies.')))
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(
    () => companies.filter(c => `${c.name} ${c.sector} ${c.headquarters}`.toLowerCase().includes(query.toLowerCase())),
    [companies, query]
  );

  const openEditor = (target: AdminCompany | 'new') => {
    setFormError('');
    setEditing(target);
    setForm(target === 'new' ? emptyCompany : {
      name: target.name, sector: target.sector, description: target.description, founded: target.founded,
      headquarters: target.headquarters, website: target.website ?? '', valuation: String(target.valuation),
      revenue: String(target.revenue), employees: String(target.employees),
    });
  };

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    setFormError('');
    setSaving(true);
    const payload: CompanyInput = {
      name: form.name.trim(), sector: form.sector.trim(), description: form.description.trim(), founded: form.founded.trim(),
      headquarters: form.headquarters.trim(), website: form.website.trim() || null, valuation: Number(form.valuation),
      revenue: Number(form.revenue), employees: Number(form.employees),
    };
    try {
      if (editing === 'new') {
        const created = await adminApi.createCompany(payload);
        setCompanies(prev => [...prev, { ...created, latestValuation: null, _count: { portfolioHoldings: 0, opportunities: 0 } }].sort((a, b) => a.name.localeCompare(b.name)));
        setNotice(`${created.name} added.`);
      } else if (editing) {
        const updated = await adminApi.updateCompany(editing.id, payload);
        setCompanies(prev => prev.map(c => (c.id === updated.id ? { ...c, ...updated } : c)));
        setNotice('Company updated.');
      }
      setEditing(null);
    } catch (cause) {
      setFormError(getErrorMessage(cause));
    } finally {
      setSaving(false);
    }
  };

  const remove = async (company: AdminCompany) => {
    if (!window.confirm(`Delete ${company.name}? This cannot be undone.`)) return;
    setError('');
    try {
      await adminApi.deleteCompany(company.id);
      setCompanies(prev => prev.filter(c => c.id !== company.id));
      setNotice(`${company.name} deleted.`);
    } catch (cause) {
      setError(getErrorMessage(cause));
    }
  };

  if (loading) return <Spinner />;

  return (
    <div className="space-y-6 animate-fadeIn">
      <PageHeader
        title="Companies"
        description="Portfolio companies and their valuations. Recording a valuation revalues every active holding in that company."
        actions={<Button onClick={() => openEditor('new')}><Plus className="w-4 h-4" /> Add company</Button>}
      />
      {error && <Alert>{error}</Alert>}
      {notice && <Alert tone="success">{notice}</Alert>}

      <Card className="p-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30" />
          <input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search companies" aria-label="Search companies" className={`${inputClass} pl-9`} />
        </div>
      </Card>

      <Card className="overflow-x-auto">
        {filtered.length === 0 ? (
          <EmptyState title={companies.length === 0 ? 'No companies yet' : 'No companies match'} description={companies.length === 0 ? 'Add a company to create opportunities in it.' : undefined} />
        ) : (
          <table className="w-full text-sm text-left">
            <thead className="text-white/50 border-b border-[#2A2A2A]">
              <tr>
                <th className="p-4 font-normal">Company</th>
                <th className="p-4 font-normal">Unit price</th>
                <th className="p-4 font-normal">Opportunities</th>
                <th className="p-4 font-normal">Holdings</th>
                <th className="p-4 font-normal"><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(company => {
                const inUse = (company._count?.opportunities ?? 0) + (company._count?.portfolioHoldings ?? 0) > 0;
                return (
                  <tr key={company.id} className="border-b border-[#2A2A2A] last:border-0">
                    <td className="p-4">
                      <p className="text-white font-medium">{company.name}</p>
                      <p className="text-white/50 text-xs">{company.sector}{company.headquarters ? ` · ${company.headquarters}` : ''}</p>
                    </td>
                    <td className="p-4">
                      {company.latestValuation ? (
                        <><p className="text-white">{formatMoney(company.latestValuation.pricePerUnit)}</p><p className="text-white/40 text-xs">as of {formatDate(company.latestValuation.effectiveDate)}</p></>
                      ) : <span className="text-white/40">Not valued</span>}
                    </td>
                    <td className="p-4 text-white/70">{company._count?.opportunities ?? 0}</td>
                    <td className="p-4 text-white/70">{company._count?.portfolioHoldings ?? 0}</td>
                    <td className="p-4">
                      <div className="flex justify-end gap-1">
                        <Button size="sm" variant="ghost" onClick={() => setValuing(company)} className="whitespace-nowrap"><LineChart className="w-4 h-4" /> Valuations</Button>
                        <Button size="sm" variant="ghost" onClick={() => openEditor(company)} aria-label={`Edit ${company.name}`} title="Edit"><Pencil className="w-4 h-4" /></Button>
                        {!inUse && <Button size="sm" variant="ghost" onClick={() => remove(company)} aria-label={`Delete ${company.name}`} title="Delete"><Trash2 className="w-4 h-4" /></Button>}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </Card>

      {editing && (
        <Modal title={editing === 'new' ? 'Add company' : `Edit ${editing.name}`} onClose={() => setEditing(null)} wide>
          <form onSubmit={save} className="space-y-4">
            {formError && <Alert>{formError}</Alert>}
            <div className="grid sm:grid-cols-2 gap-4">
              <Field label="Name"><input required minLength={2} maxLength={160} value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} className={inputClass} /></Field>
              <Field label="Sector"><input required minLength={2} maxLength={80} value={form.sector} onChange={e => setForm({ ...form, sector: e.target.value })} className={inputClass} /></Field>
              <Field label="Headquarters"><input maxLength={160} value={form.headquarters} onChange={e => setForm({ ...form, headquarters: e.target.value })} className={inputClass} /></Field>
              <Field label="Founded"><input maxLength={20} value={form.founded} onChange={e => setForm({ ...form, founded: e.target.value })} placeholder="e.g. 2019" className={inputClass} /></Field>
              <Field label="Website" className="sm:col-span-2"><input type="url" maxLength={300} value={form.website} onChange={e => setForm({ ...form, website: e.target.value })} placeholder="https://" className={inputClass} /></Field>
              <Field label="Company valuation (USD)"><input type="number" min="0" step="0.01" value={form.valuation} onChange={e => setForm({ ...form, valuation: e.target.value })} className={inputClass} /></Field>
              <Field label="Annual revenue (USD)"><input type="number" min="0" step="0.01" value={form.revenue} onChange={e => setForm({ ...form, revenue: e.target.value })} className={inputClass} /></Field>
              <Field label="Employees"><input type="number" min="0" step="1" value={form.employees} onChange={e => setForm({ ...form, employees: e.target.value })} className={inputClass} /></Field>
              <Field label="Description" className="sm:col-span-2"><textarea rows={3} maxLength={5000} value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} className={inputClass} /></Field>
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setEditing(null)}>Cancel</Button>
              <Button type="submit" disabled={saving}>{saving ? 'Saving…' : 'Save'}</Button>
            </div>
          </form>
        </Modal>
      )}

      {valuing && (
        <ValuationsModal
          company={valuing}
          onClose={() => setValuing(null)}
          onRecorded={(valuation) => {
            setCompanies(prev => prev.map(c => {
              if (c.id !== valuing.id) return c;
              const isLatest = !c.latestValuation || new Date(valuation.effectiveDate) >= new Date(c.latestValuation.effectiveDate);
              return isLatest ? { ...c, latestValuation: { pricePerUnit: valuation.pricePerUnit, effectiveDate: valuation.effectiveDate } } : c;
            }));
            setNotice(`Valuation recorded. ${valuation.revaluedHoldings ?? 0} holding(s) revalued.`);
          }}
        />
      )}
    </div>
  );
}

function ValuationsModal({ company, onClose, onRecorded }: { company: AdminCompany; onClose: () => void; onRecorded: (v: Valuation) => void }) {
  const [history, setHistory] = useState<Valuation[] | null>(null);
  const [form, setForm] = useState({ pricePerUnit: '', effectiveDate: new Date().toISOString().slice(0, 10), note: '' });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    adminApi.getValuations(company.id).then(setHistory).catch(cause => setError(getErrorMessage(cause)));
  }, [company.id]);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');
    const price = Number(form.pricePerUnit);
    const effective = new Date(`${form.effectiveDate}T12:00:00`);
    if (effective > new Date()) effective.setTime(Date.now() - 1000);
    if (!window.confirm(`Record ${formatMoney(price)} per unit for ${company.name}? Investors will see the new value of their holdings.`)) return;
    setSaving(true);
    try {
      const recorded = await adminApi.recordValuation(company.id, { pricePerUnit: price, effectiveDate: effective.toISOString(), note: form.note.trim() });
      setHistory(prev => [recorded, ...(prev ?? [])].sort((a, b) => +new Date(b.effectiveDate) - +new Date(a.effectiveDate)));
      setForm({ ...form, pricePerUnit: '', note: '' });
      onRecorded(recorded);
    } catch (cause) {
      setError(getErrorMessage(cause));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal title={`${company.name} valuations`} onClose={onClose} wide>
      <form onSubmit={submit} className="space-y-4 mb-6">
        {error && <Alert>{error}</Alert>}
        <div className="grid sm:grid-cols-3 gap-3">
          <Field label="Price per unit (USD)"><input required type="number" min="0.0001" step="any" value={form.pricePerUnit} onChange={e => setForm({ ...form, pricePerUnit: e.target.value })} className={inputClass} /></Field>
          <Field label="Effective date"><input required type="date" max={new Date().toISOString().slice(0, 10)} value={form.effectiveDate} onChange={e => setForm({ ...form, effectiveDate: e.target.value })} className={inputClass} /></Field>
          <Field label="Basis / note"><input maxLength={1000} value={form.note} onChange={e => setForm({ ...form, note: e.target.value })} placeholder="e.g. Q4 board mark" className={inputClass} /></Field>
        </div>
        <p className="text-xs text-white/40">The latest valuation by effective date sets the current price of all active holdings. Back-dated entries are kept as history only.</p>
        <div className="flex justify-end"><Button type="submit" disabled={saving}>{saving ? 'Recording…' : 'Record valuation'}</Button></div>
      </form>
      <h3 className="text-sm text-white/60 mb-2">History</h3>
      {history === null ? <Spinner /> : history.length === 0 ? <p className="text-white/40 text-sm">No valuations recorded. Holdings are carried at their purchase price.</p> : (
        <div className="max-h-64 overflow-y-auto border border-[#2A2A2A] rounded-lg">
          <table className="w-full text-sm">
            <tbody>
              {history.map(v => (
                <tr key={v.id} className="border-b border-[#2A2A2A] last:border-0">
                  <td className="p-3 text-white">{formatMoney(v.pricePerUnit)}</td>
                  <td className="p-3 text-white/60">{formatDate(v.effectiveDate)}</td>
                  <td className="p-3 text-white/50">{v.note || '—'}</td>
                  <td className="p-3 text-white/40 text-xs">{v.recordedBy?.name || v.recordedBy?.email || ''}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Modal>
  );
}
