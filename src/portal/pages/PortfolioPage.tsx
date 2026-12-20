import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowDownRight, ArrowUpRight, Building2, Search, TrendingUp } from 'lucide-react';
import type { PortfolioHolding } from '@/lib/api/types';
import { useData } from '../contexts/DataContext';
import { Card, Spinner, StatCard } from '../components/admin/ui';
import { formatDate, formatMoney } from '../components/admin/format';

type StatusFilter = 'ACTIVE' | 'EXITED' | 'ALL';

const cost = (h: PortfolioHolding) => h.shares * h.purchasePrice;

export default function PortfolioPage() {
  const { portfolio, isLoading } = useData();
  const [query, setQuery] = useState('');
  const [sector, setSector] = useState('All');
  const [status, setStatus] = useState<StatusFilter>('ACTIVE');

  const sectors = useMemo(() => ['All', ...Array.from(new Set(portfolio.map(h => h.company.sector).filter(Boolean))).sort()], [portfolio]);

  if (isLoading.portfolio && portfolio.length === 0) return <Spinner />;

  const active = portfolio.filter(h => h.status === 'ACTIVE');
  const totalValue = active.reduce((sum, h) => sum + h.value, 0);
  const totalCost = active.reduce((sum, h) => sum + cost(h), 0);
  const change = totalValue - totalCost;

  const allocation = Object.entries(
    active.reduce<Record<string, number>>((acc, h) => {
      const key = h.company.sector || 'Other';
      acc[key] = (acc[key] ?? 0) + h.value;
      return acc;
    }, {}),
  ).sort((a, b) => b[1] - a[1]);

  const needle = query.trim().toLowerCase();
  const rows = portfolio.filter(h =>
    (status === 'ALL' || h.status === status)
    && (sector === 'All' || h.company.sector === sector)
    && (!needle || h.company.name.toLowerCase().includes(needle) || (h.company.sector || '').toLowerCase().includes(needle)),
  );

  return (
    <div className="space-y-6 animate-fadeIn">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-white">Portfolio</h1>
          <p className="text-white/50 mt-1">Every holding TerraVest has recorded for you, at the latest recorded price.</p>
        </div>
        <Link to="/portal/opportunities" className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#8FB8A3] text-[#0A0A0A] font-medium hover:bg-[#7BA391] transition-colors self-start">
          <TrendingUp className="w-4 h-4" /> Browse opportunities
        </Link>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard label="Recorded value" value={formatMoney(totalValue)} accent />
        <StatCard label="Purchase cost" value={formatMoney(totalCost)} />
        <StatCard
          label="Unrealized change"
          value={<span className={change > 0 ? 'text-[#8FB8A3]' : change < 0 ? 'text-red-400' : ''}>{change > 0 ? '+' : ''}{formatMoney(change)}</span>}
          hint={totalCost > 0 ? `${change >= 0 ? '+' : ''}${((change / totalCost) * 100).toFixed(1)}% on cost` : undefined}
        />
        <StatCard label="Companies" value={new Set(active.map(h => h.company.id)).size} hint={`${active.length} active ${active.length === 1 ? 'holding' : 'holdings'}`} />
      </div>

      {portfolio.length === 0 ? (
        <Card className="p-10 text-center">
          <Building2 className="w-10 h-10 text-white/20 mx-auto mb-3" />
          <h2 className="text-lg text-white">No holdings yet</h2>
          <p className="text-white/50 mt-1 max-w-md mx-auto">When you request an opportunity and the team confirms your funds, the holding is recorded here.</p>
        </Card>
      ) : (
        <>
          {allocation.length > 0 && (
            <Card className="p-5">
              <h2 className="text-lg font-medium text-white mb-4">Allocation by sector</h2>
              <ul className="space-y-3">
                {allocation.map(([name, value]) => {
                  const pct = totalValue > 0 ? (value / totalValue) * 100 : 0;
                  return (
                    <li key={name}>
                      <div className="flex justify-between text-sm mb-1"><span className="text-white/80">{name}</span><span className="text-white/60">{formatMoney(value)} · {pct.toFixed(1)}%</span></div>
                      <div className="h-2 rounded-full bg-[#1A1A1A] overflow-hidden" role="presentation"><div className="h-full bg-[#8FB8A3] rounded-full" style={{ width: `${pct}%` }} /></div>
                    </li>
                  );
                })}
              </ul>
            </Card>
          )}

          <Card className="p-4 flex flex-col md:flex-row gap-3">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30" />
              <input
                type="search"
                value={query}
                onChange={e => setQuery(e.target.value)}
                placeholder="Search companies"
                aria-label="Search companies"
                className="w-full bg-[#1A1A1A] border border-[#2A2A2A] rounded-lg pl-9 pr-3 py-2 text-white placeholder-white/30 focus:border-[#8FB8A3] focus:outline-none"
              />
            </div>
            <select value={sector} onChange={e => setSector(e.target.value)} aria-label="Sector" className="bg-[#1A1A1A] border border-[#2A2A2A] rounded-lg px-3 py-2 text-white focus:border-[#8FB8A3] focus:outline-none">
              {sectors.map(s => <option key={s} value={s}>{s === 'All' ? 'All sectors' : s}</option>)}
            </select>
            <div className="flex bg-[#1A1A1A] border border-[#2A2A2A] rounded-lg p-1" role="group" aria-label="Holding status">
              {(['ACTIVE', 'EXITED', 'ALL'] as const).map(s => (
                <button key={s} onClick={() => setStatus(s)} aria-pressed={status === s}
                  className={`px-3 py-1.5 rounded-md text-sm transition-colors ${status === s ? 'bg-[#2A2A2A] text-white' : 'text-white/50 hover:text-white'}`}>
                  {s === 'ACTIVE' ? 'Held' : s === 'EXITED' ? 'Exited' : 'All'}
                </button>
              ))}
            </div>
          </Card>

          <Card className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[#2A2A2A] text-white/50 text-left">
                  <th className="py-3 px-5 font-normal">Company</th>
                  <th className="py-3 px-5 font-normal">Acquired</th>
                  <th className="py-3 px-5 font-normal text-right">Units</th>
                  <th className="py-3 px-5 font-normal text-right">Cost</th>
                  <th className="py-3 px-5 font-normal text-right">Value</th>
                  <th className="py-3 px-5 font-normal text-right">Change</th>
                </tr>
              </thead>
              <tbody>
                {rows.map(h => {
                  const up = h.change >= 0;
                  return (
                    <tr key={h.id} className="border-b border-[#2A2A2A] last:border-0 hover:bg-white/[0.02]">
                      <td className="py-3 px-5">
                        <Link to={`/portal/portfolio/${h.company.id}`} className="flex items-center gap-3 group">
                          <span className="w-9 h-9 bg-[#8FB8A3]/10 rounded-lg flex items-center justify-center shrink-0"><Building2 className="w-4 h-4 text-[#8FB8A3]" /></span>
                          <span>
                            <span className="text-white group-hover:text-[#8FB8A3] transition-colors">{h.company.name}</span>
                            <span className="block text-xs text-white/40">{h.company.sector}{h.status === 'EXITED' ? ` · exited ${h.exitedAt ? formatDate(h.exitedAt) : ''}` : ''}</span>
                          </span>
                        </Link>
                      </td>
                      <td className="py-3 px-5 text-white/70">{formatDate(h.createdAt)}</td>
                      <td className="py-3 px-5 text-right text-white/80">{h.shares.toLocaleString('en-US', { maximumFractionDigits: 4 })}</td>
                      <td className="py-3 px-5 text-right text-white/80">{formatMoney(cost(h))}</td>
                      <td className="py-3 px-5 text-right text-white">{formatMoney(h.value)}</td>
                      <td className={`py-3 px-5 text-right ${up ? 'text-[#8FB8A3]' : 'text-red-400'}`}>
                        <span className="inline-flex items-center gap-1">{up ? <ArrowUpRight className="w-3.5 h-3.5" /> : <ArrowDownRight className="w-3.5 h-3.5" />}{up ? '+' : ''}{h.changePercent.toFixed(1)}%</span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {rows.length === 0 && <p className="text-center text-white/50 py-10">No holdings match these filters.</p>}
          </Card>
        </>
      )}
    </div>
  );
}
