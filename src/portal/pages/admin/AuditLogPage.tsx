import { useEffect, useMemo, useState } from 'react';
import { adminApi, type AuditEntry } from '@/lib/api/admin.api';
import { Alert, Card, EmptyState, PageHeader, Spinner } from '../../components/admin/ui';
import { formatDate, inputClass } from '../../components/admin/format';
import { describeAction } from '../../components/admin/auditLabels';

const describe = (entry: AuditEntry) => describeAction(entry.action);

function summarize(details: Record<string, unknown>) {
  return Object.entries(details ?? {})
    .filter(([, value]) => value !== null && value !== '' && !(Array.isArray(value) && value.length === 0))
    .map(([key, value]) => `${key}: ${Array.isArray(value) ? value.join(', ') : String(value)}`)
    .join(' · ');
}

export default function AuditLogPage() {
  const [entries, setEntries] = useState<AuditEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [entityType, setEntityType] = useState('');

  useEffect(() => {
    adminApi.getAuditLog({ entityType: entityType || undefined, limit: 300 })
      .then(setEntries)
      .catch(() => setError('Could not load the audit log.'))
      .finally(() => setLoading(false));
  }, [entityType]);

  const types = useMemo(() => ['Company', 'Opportunity', 'InvestmentRequest', 'PortfolioHolding'], []);

  return (
    <div className="space-y-6 animate-fadeIn">
      <PageHeader title="Audit log" description="Every admin change to companies, opportunities, funding and holdings, with who made it and when. Entries cannot be edited." />
      {error && <Alert>{error}</Alert>}
      <Card className="p-4">
        <select value={entityType} onChange={e => { setLoading(true); setEntityType(e.target.value); }} aria-label="Filter by record type" className={`${inputClass} sm:w-64`}>
          <option value="">All records</option>
          {types.map(t => <option key={t} value={t}>{t.replace(/([a-z])([A-Z])/g, '$1 $2')}</option>)}
        </select>
      </Card>
      <Card className="overflow-x-auto">
        {loading ? <Spinner /> : entries.length === 0 ? <EmptyState title="No entries yet" /> : (
          <table className="w-full text-sm text-left">
            <thead className="text-white/50 border-b border-[#2A2A2A]">
              <tr><th className="p-4 font-normal">When</th><th className="p-4 font-normal">Who</th><th className="p-4 font-normal">Action</th><th className="p-4 font-normal">Details</th></tr>
            </thead>
            <tbody>
              {entries.map(entry => (
                <tr key={entry.id} className="border-b border-[#2A2A2A] last:border-0 align-top">
                  <td className="p-4 text-white/60 whitespace-nowrap">{formatDate(entry.createdAt, true)}</td>
                  <td className="p-4 text-white/80">{entry.actor?.name || entry.actor?.email || 'System'}</td>
                  <td className="p-4 text-white">{describe(entry)}</td>
                  <td className="p-4 text-white/50 text-xs break-all">{summarize(entry.details)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>
    </div>
  );
}
