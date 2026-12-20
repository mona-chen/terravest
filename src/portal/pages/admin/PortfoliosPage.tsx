import { Fragment, useEffect, useMemo, useState } from 'react';
import { ChevronDown, ChevronRight, Search } from 'lucide-react';
import { adminApi, type AdminPortfolio } from '@/lib/api/admin.api';
import { Alert, Button, Card, EmptyState, Field, Modal, PageHeader, Spinner, StatCard, StatusBadge } from '../../components/admin/ui';
import { formatDate, formatMoney, getErrorMessage, inputClass } from '../../components/admin/format';

type Holding = AdminPortfolio['holdings'][number];

export default function AdminPortfoliosPage() {
  const [portfolios, setPortfolios] = useState<AdminPortfolio[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [search, setSearch] = useState('');
  const [expanded, setExpanded] = useState<string | null>(null);
  const [exiting, setExiting] = useState<{ holding: Holding; investor: AdminPortfolio } | null>(null);

  const load = () => adminApi.getPortfolios()
    .then(setPortfolios)
    .catch(cause => setError(getErrorMessage(cause, 'Could not load portfolios.')))
    .finally(() => setLoading(false));

  useEffect(() => { load(); }, []);

  const filtered = useMemo(() => portfolios.filter(p =>
    `${p.name ?? ''} ${p.email}`.toLowerCase().includes(search.toLowerCase())
  ), [portfolios, search]);

  const totals = useMemo(() => ({
    cost: portfolios.reduce((s, p) => s + p.totalInvested, 0),
    value: portfolios.reduce((s, p) => s + p.totalValue, 0),
    withHoldings: portfolios.filter(p => p.holdingsCount > 0).length,
  }), [portfolios]);

  if (loading) return <Spinner />;

  return (
    <div className="space-y-6 animate-fadeIn">
      <PageHeader title="Investor portfolios" description="Holdings are created when cleared funds are recorded on an investment request, and revalued when you record a company valuation." />
      {error && <Alert>{error}</Alert>}
      {notice && <Alert tone="success">{notice}</Alert>}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard label="Investors with holdings" value={totals.withHoldings} />
        <StatCard label="Active cost basis" value={formatMoney(totals.cost, true)} />
        <StatCard label="Recorded value" value={formatMoney(totals.value, true)} accent hint={totals.cost > 0 ? `${(((totals.value - totals.cost) / totals.cost) * 100).toFixed(1)}% vs cost` : undefined} />
      </div>

      <Card className="p-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30" />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search investor by name or email" aria-label="Search portfolios" className={`${inputClass} pl-9`} />
        </div>
      </Card>

      <Card className="overflow-x-auto">
        {filtered.length === 0 ? <EmptyState title="No portfolios found" /> : (
          <table className="w-full text-sm text-left">
            <thead className="text-white/50 border-b border-[#2A2A2A]">
              <tr><th className="p-4 w-8" /><th className="p-4 font-normal">Investor</th><th className="p-4 font-normal">Holdings</th><th className="p-4 font-normal">Cost basis</th><th className="p-4 font-normal">Recorded value</th><th className="p-4 font-normal">Status</th></tr>
            </thead>
            <tbody>
              {filtered.map(item => {
                const open = expanded === item.id;
                return (
                  <Fragment key={item.id}>
                    <tr className="border-b border-[#2A2A2A] cursor-pointer hover:bg-white/[0.02]" onClick={() => setExpanded(open ? null : item.id)}>
                      <td className="p-4 text-white/40">{item.holdingsCount > 0 && (open ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />)}</td>
                      <td className="p-4"><p className="text-white">{item.name}</p><p className="text-white/40 text-xs">{item.email}</p></td>
                      <td className="p-4 text-white/70">{item.holdingsCount}</td>
                      <td className="p-4 text-white/70">{formatMoney(item.totalInvested)}</td>
                      <td className="p-4 text-white">{formatMoney(item.totalValue)}</td>
                      <td className="p-4">{item.holdingsCount > 0 ? <StatusBadge status={item.status} /> : <span className="text-white/40 text-xs">No holdings</span>}</td>
                    </tr>
                    {open && item.holdings.length > 0 && (
                      <tr className="border-b border-[#2A2A2A] bg-[#101010]">
                        <td />
                        <td colSpan={5} className="p-4">
                          <table className="w-full text-xs">
                            <thead className="text-white/40"><tr><th className="py-2 font-normal text-left">Company</th><th className="py-2 font-normal text-left">Units</th><th className="py-2 font-normal text-left">Cost / unit</th><th className="py-2 font-normal text-left">Current / unit</th><th className="py-2 font-normal text-left">Value</th><th className="py-2 font-normal text-left">Since</th><th className="py-2 font-normal text-left">Status</th><th /></tr></thead>
                            <tbody>
                              {item.holdings.map(h => (
                                <tr key={h.id} className="border-t border-[#2A2A2A]">
                                  <td className="py-2 text-white">{h.company?.name}</td>
                                  <td className="py-2 text-white/70">{h.shares.toLocaleString('en-US', { maximumFractionDigits: 4 })}</td>
                                  <td className="py-2 text-white/70">{formatMoney(h.purchasePrice)}</td>
                                  <td className="py-2 text-white/70">{formatMoney(h.currentPrice)}</td>
                                  <td className="py-2 text-white">{formatMoney(h.value)}</td>
                                  <td className="py-2 text-white/50">{formatDate(h.createdAt)}</td>
                                  <td className="py-2"><StatusBadge status={h.status} /></td>
                                  <td className="py-2 text-right">{h.status === 'ACTIVE' && <Button size="sm" variant="ghost" onClick={e => { e.stopPropagation(); setExiting({ holding: h, investor: item }); }}>Record exit</Button>}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        )}
      </Card>

      {exiting && (
        <ExitModal
          holding={exiting.holding}
          investorName={exiting.investor.name || exiting.investor.email}
          onClose={() => setExiting(null)}
          onDone={() => { setExiting(null); setNotice('Exit recorded.'); load(); }}
        />
      )}
    </div>
  );
}

function ExitModal({ holding, investorName, onClose, onDone }: { holding: Holding; investorName: string; onClose: () => void; onDone: () => void }) {
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    try {
      await adminApi.exitHolding(holding.id, note.trim());
      onDone();
    } catch (cause) {
      setError(getErrorMessage(cause));
      setSaving(false);
    }
  };

  return (
    <Modal title="Record holding exit" onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <p className="text-white/60 text-sm">{investorName} · {holding.company?.name} · {formatMoney(holding.value)}</p>
        <p className="text-white/50 text-xs">This marks the holding as exited and removes it from the investor’s active portfolio value. Record the distribution or sale proceeds through your normal settlement process.</p>
        {error && <Alert>{error}</Alert>}
        <Field label="Exit note" hint="Reason and settlement reference."><textarea required minLength={3} maxLength={1000} rows={3} value={note} onChange={e => setNote(e.target.value)} className={inputClass} /></Field>
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="danger" disabled={saving}>{saving ? 'Saving…' : 'Record exit'}</Button>
        </div>
      </form>
    </Modal>
  );
}
