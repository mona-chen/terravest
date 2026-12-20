import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Search, Pencil, Lock, Unlock } from 'lucide-react';
import { adminApi, type AdminCompany, type AdminOpportunity, type OpportunityInput } from '@/lib/api/admin.api';
import { Alert, Button, Card, EmptyState, Field, Modal, PageHeader, Spinner, StatCard, StatusBadge } from '../../components/admin/ui';
import { formatDate, formatMoney, getErrorMessage, inputClass } from '../../components/admin/format';

type FormState = {
  companyId: string;
  title: string;
  description: string;
  terms: string;
  riskDisclosure: string;
  targetAmount: string;
  minimumInvestment: string;
  maxInvestment: string;
  unitPrice: string;
  closesAt: string;
};

const emptyForm: FormState = {
  companyId: '', title: '', description: '', terms: '', riskDisclosure: '',
  targetAmount: '', minimumInvestment: '', maxInvestment: '', unitPrice: '1', closesAt: '',
};

const toLocalInput = (iso: string | null) => (iso ? new Date(iso).toISOString().slice(0, 16) : '');

function isAccepting(opp: AdminOpportunity) {
  return opp.status === 'OPEN' && (!opp.closesAt || new Date(opp.closesAt) > new Date());
}

export default function AdminOpportunitiesPage() {
  const [opportunities, setOpportunities] = useState<AdminOpportunity[]>([]);
  const [companies, setCompanies] = useState<AdminCompany[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'OPEN' | 'CLOSED'>('ALL');
  const [editing, setEditing] = useState<AdminOpportunity | 'new' | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    Promise.all([adminApi.getOpportunities(), adminApi.getCompanies()])
      .then(([opps, comps]) => { setOpportunities(opps); setCompanies(comps); })
      .catch(cause => setLoadError(getErrorMessage(cause, 'Could not load opportunities.')))
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => opportunities.filter(opp => {
    const text = `${opp.title} ${opp.company?.name ?? ''} ${opp.company?.sector ?? ''}`.toLowerCase();
    const status = isAccepting(opp) ? 'OPEN' : 'CLOSED';
    return text.includes(query.toLowerCase()) && (statusFilter === 'ALL' || status === statusFilter);
  }), [opportunities, query, statusFilter]);

  const totals = useMemo(() => ({
    target: opportunities.filter(isAccepting).reduce((sum, o) => sum + o.targetAmount, 0),
    raised: opportunities.reduce((sum, o) => sum + o.raisedAmount, 0),
    open: opportunities.filter(isAccepting).length,
    requests: opportunities.reduce((sum, o) => sum + (o._count?.investmentRequests ?? 0), 0),
  }), [opportunities]);

  const openEditor = useCallback((target: AdminOpportunity | 'new') => {
    setFormError('');
    setEditing(target);
    if (target === 'new') {
      setForm({ ...emptyForm, companyId: companies[0]?.id ?? '' });
    } else {
      setForm({
        companyId: target.companyId,
        title: target.title,
        description: target.description,
        terms: target.terms,
        riskDisclosure: target.riskDisclosure,
        targetAmount: String(target.targetAmount),
        minimumInvestment: String(target.minimumInvestment),
        maxInvestment: target.maxInvestment != null ? String(target.maxInvestment) : '',
        unitPrice: String(target.unitPrice),
        closesAt: toLocalInput(target.closesAt),
      });
    }
  }, [companies]);

  const replace = (item: AdminOpportunity) =>
    setOpportunities(prev => prev.some(o => o.id === item.id) ? prev.map(o => (o.id === item.id ? { ...o, ...item } : o)) : [item, ...prev]);

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    setFormError('');
    const payload: OpportunityInput = {
      title: form.title.trim(),
      description: form.description.trim(),
      terms: form.terms.trim(),
      riskDisclosure: form.riskDisclosure.trim(),
      targetAmount: Number(form.targetAmount),
      minimumInvestment: Number(form.minimumInvestment),
      maxInvestment: form.maxInvestment ? Number(form.maxInvestment) : null,
      unitPrice: Number(form.unitPrice),
      closesAt: form.closesAt ? new Date(form.closesAt).toISOString() : null,
    };
    if (!payload.riskDisclosure) { setFormError('Add a risk disclosure before publishing an opportunity to investors.'); return; }
    setSaving(true);
    try {
      if (editing === 'new') {
        const created = await adminApi.createOpportunity({ ...payload, companyId: form.companyId });
        replace({ ...created, _count: { investmentRequests: 0 } });
        setNotice(`“${created.title}” is now open to eligible investors.`);
      } else if (editing) {
        replace(await adminApi.updateOpportunity(editing.id, payload));
        setNotice('Opportunity updated.');
      }
      setEditing(null);
    } catch (cause) {
      setFormError(getErrorMessage(cause));
    } finally {
      setSaving(false);
    }
  };

  const toggleStatus = async (opp: AdminOpportunity) => {
    const next = isAccepting(opp) ? 'CLOSED' : 'OPEN';
    const message = next === 'CLOSED'
      ? `Close “${opp.title}”? Investors will no longer be able to submit requests. Existing requests are unaffected.`
      : `Reopen “${opp.title}” to new requests?`;
    if (!window.confirm(message)) return;
    setNotice('');
    try {
      replace(await adminApi.updateOpportunity(opp.id, { status: next }));
      setNotice(next === 'CLOSED' ? 'Opportunity closed to new requests.' : 'Opportunity reopened.');
    } catch (cause) {
      setNotice('');
      setLoadError(getErrorMessage(cause));
      if (next === 'OPEN') openEditor(opp);
    }
  };

  if (loading) return <Spinner />;

  const fundedRecorded = editing && editing !== 'new' && editing.raisedAmount > 0;

  return (
    <div className="space-y-6 animate-fadeIn">
      <PageHeader
        title="Investment opportunities"
        description="Publish offerings to eligible investors, set their limits and close them when the round is complete."
        actions={<Button onClick={() => openEditor('new')} disabled={companies.length === 0}><Plus className="w-4 h-4" /> New opportunity</Button>}
      />

      {companies.length === 0 && (
        <Alert tone="info">Add a company first. Opportunities are always offered in a company. <Link to="/portal/admin/companies" className="underline">Go to companies</Link></Alert>
      )}
      {loadError && <Alert>{loadError}</Alert>}
      {notice && <Alert tone="success">{notice}</Alert>}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Open opportunities" value={totals.open} />
        <StatCard label="Open target" value={formatMoney(totals.target, true)} />
        <StatCard label="Funds recorded" value={formatMoney(totals.raised, true)} accent />
        <StatCard label="Requests received" value={totals.requests} />
      </div>

      <Card className="p-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30" />
          <input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search by title, company or sector" className={`${inputClass} pl-9`} aria-label="Search opportunities" />
        </div>
        <select value={statusFilter} onChange={e => setStatusFilter(e.target.value as typeof statusFilter)} className={`${inputClass} sm:w-44`} aria-label="Filter by status">
          <option value="ALL">All statuses</option>
          <option value="OPEN">Accepting requests</option>
          <option value="CLOSED">Closed</option>
        </select>
      </Card>

      <Card className="overflow-x-auto">
        {filtered.length === 0 ? (
          <EmptyState
            title={opportunities.length === 0 ? 'No opportunities yet' : 'No opportunities match'}
            description={opportunities.length === 0 ? 'Create the first offering to let approved investors request an allocation.' : 'Try a different search or status.'}
          />
        ) : (
          <table className="w-full text-sm text-left">
            <thead className="text-white/50 border-b border-[#2A2A2A]">
              <tr>
                <th className="p-4 font-normal">Opportunity</th>
                <th className="p-4 font-normal">Raised</th>
                <th className="p-4 font-normal">Limits</th>
                <th className="p-4 font-normal">Closes</th>
                <th className="p-4 font-normal">Status</th>
                <th className="p-4 font-normal"><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(opp => {
                const progress = opp.targetAmount > 0 ? Math.min((opp.raisedAmount / opp.targetAmount) * 100, 100) : 0;
                const accepting = isAccepting(opp);
                return (
                  <tr key={opp.id} className="border-b border-[#2A2A2A] last:border-0 align-top">
                    <td className="p-4">
                      <p className="text-white font-medium">{opp.title}</p>
                      <p className="text-white/50 text-xs mt-0.5">{opp.company?.name} · {opp.company?.sector}</p>
                      <p className="text-white/40 text-xs mt-0.5">{opp._count?.investmentRequests ?? 0} requests · unit {formatMoney(opp.unitPrice)}</p>
                    </td>
                    <td className="p-4 min-w-[180px]">
                      <p className="text-white">{formatMoney(opp.raisedAmount)} <span className="text-white/40">of {formatMoney(opp.targetAmount)}</span></p>
                      <div className="h-1.5 bg-[#2A2A2A] rounded-full mt-2 overflow-hidden">
                        <div className="h-full bg-[#8FB8A3] rounded-full" style={{ width: `${progress}%` }} />
                      </div>
                    </td>
                    <td className="p-4 text-white/70 whitespace-nowrap">
                      {formatMoney(opp.minimumInvestment)} – {opp.maxInvestment != null ? formatMoney(opp.maxInvestment) : 'no max'}
                    </td>
                    <td className="p-4 text-white/70 whitespace-nowrap">{formatDate(opp.closesAt)}</td>
                    <td className="p-4">
                      <StatusBadge status={accepting ? 'OPEN' : 'CLOSED'} label={accepting ? 'Open' : opp.status === 'OPEN' ? 'Past close date' : 'Closed'} />
                    </td>
                    <td className="p-4">
                      <div className="flex justify-end gap-1">
                        <Button size="sm" variant="ghost" onClick={() => openEditor(opp)} aria-label={`Edit ${opp.title}`} title="Edit"><Pencil className="w-4 h-4" /></Button>
                        <Button size="sm" variant="ghost" onClick={() => toggleStatus(opp)} aria-label={`${accepting ? 'Close' : 'Reopen'} ${opp.title}`} title={accepting ? 'Close to new requests' : 'Reopen'}>
                          {accepting ? <Lock className="w-4 h-4" /> : <Unlock className="w-4 h-4" />}
                        </Button>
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
        <Modal title={editing === 'new' ? 'New opportunity' : `Edit ${editing.title}`} onClose={() => setEditing(null)} wide>
          <form onSubmit={save} className="space-y-4">
            {formError && <Alert>{formError}</Alert>}
            <div className="grid sm:grid-cols-2 gap-4">
              <Field label="Company" className="sm:col-span-2">
                <select required disabled={editing !== 'new'} value={form.companyId} onChange={e => setForm({ ...form, companyId: e.target.value })} className={inputClass}>
                  {companies.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </Field>
              <Field label="Title" className="sm:col-span-2">
                <input required minLength={3} maxLength={200} value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} className={inputClass} />
              </Field>
              <Field label="Target amount (USD)">
                <input required type="number" min="0.01" step="0.01" value={form.targetAmount} onChange={e => setForm({ ...form, targetAmount: e.target.value })} className={inputClass} />
              </Field>
              <Field label="Unit price (USD)" hint={fundedRecorded ? 'Locked: funds have been recorded.' : 'Price of one unit. Holdings are recorded in units.'}>
                <input required type="number" min="0.0001" step="any" disabled={!!fundedRecorded} value={form.unitPrice} onChange={e => setForm({ ...form, unitPrice: e.target.value })} className={inputClass} />
              </Field>
              <Field label="Minimum investment (USD)">
                <input required type="number" min="0.01" step="0.01" value={form.minimumInvestment} onChange={e => setForm({ ...form, minimumInvestment: e.target.value })} className={inputClass} />
              </Field>
              <Field label="Maximum investment (USD)" hint="Leave empty for no maximum.">
                <input type="number" min="0.01" step="0.01" value={form.maxInvestment} onChange={e => setForm({ ...form, maxInvestment: e.target.value })} className={inputClass} />
              </Field>
              <Field label="Closes at" hint="Requests are refused after this time. Optional." className="sm:col-span-2">
                <input type="datetime-local" value={form.closesAt} onChange={e => setForm({ ...form, closesAt: e.target.value })} className={inputClass} />
              </Field>
              <Field label="Description" className="sm:col-span-2">
                <textarea rows={3} maxLength={10000} value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} className={inputClass} />
              </Field>
              <Field label="Terms" hint="Return terms, holding period, fees." className="sm:col-span-2">
                <textarea rows={3} maxLength={10000} value={form.terms} onChange={e => setForm({ ...form, terms: e.target.value })} className={inputClass} />
              </Field>
              <Field label="Risk disclosure" hint="Shown to investors before they submit a request. Required." className="sm:col-span-2">
                <textarea required rows={3} maxLength={10000} value={form.riskDisclosure} onChange={e => setForm({ ...form, riskDisclosure: e.target.value })} className={inputClass} />
              </Field>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="secondary" onClick={() => setEditing(null)}>Cancel</Button>
              <Button type="submit" disabled={saving}>{saving ? 'Saving…' : editing === 'new' ? 'Publish opportunity' : 'Save changes'}</Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
