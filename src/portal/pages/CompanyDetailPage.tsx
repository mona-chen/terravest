import { Link, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useData } from '../contexts/DataContext';
import { Card, Spinner, StatCard } from '../components/admin/ui';
import { formatDate, formatMoney } from '../components/admin/format';
import DocumentList from '../components/DocumentList';

export default function CompanyDetailPage() {
  const { companyId } = useParams<{ companyId: string }>();
  const { portfolio, documents, isLoading } = useData();

  if (isLoading.portfolio && portfolio.length === 0) return <Spinner />;

  const holdings = portfolio.filter(h => h.company.id === companyId);
  const company = holdings[0]?.company;
  if (!company) {
    return (
      <div className="space-y-3">
        <h1 className="text-xl text-white">Holding not found</h1>
        <p className="text-white/50">You don't have a recorded holding in this company.</p>
        <Link to="/portal/portfolio" className="text-[#8FB8A3] hover:underline">Back to portfolio</Link>
      </div>
    );
  }

  const active = holdings.filter(h => h.status === 'ACTIVE');
  const value = active.reduce((sum, h) => sum + h.value, 0);
  const cost = active.reduce((sum, h) => sum + h.shares * h.purchasePrice, 0);
  const units = active.reduce((sum, h) => sum + h.shares, 0);
  const companyDocuments = documents.filter(doc => doc.companyId === companyId);

  return (
    <div className="space-y-6 animate-fadeIn">
      <Link to="/portal/portfolio" className="inline-flex items-center gap-1.5 text-sm text-[#8FB8A3] hover:underline"><ArrowLeft className="w-4 h-4" /> Portfolio</Link>
      <Card className="p-6">
        <h1 className="text-2xl font-semibold text-white">{company.name}</h1>
        <p className="text-white/50 mt-1">{[company.sector, company.headquarters].filter(Boolean).join(' · ')}</p>
        {company.description && <p className="text-white/70 mt-4 leading-relaxed">{company.description}</p>}
      </Card>
      <div className="grid sm:grid-cols-4 gap-3">
        <StatCard label="Recorded value" value={formatMoney(value)} accent />
        <StatCard label="Purchase cost" value={formatMoney(cost)} />
        <StatCard label="Unrealized change" value={formatMoney(value - cost)} />
        <StatCard label="Units held" value={units.toLocaleString('en-US', { maximumFractionDigits: 4 })} />
      </div>
      <Card className="p-5">
        <h2 className="text-lg font-medium text-white mb-4">Your positions</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-white/50 text-left"><tr><th className="pb-2 font-normal">Acquired</th><th className="pb-2 font-normal">Units</th><th className="pb-2 font-normal">Price paid</th><th className="pb-2 font-normal">Current price</th><th className="pb-2 font-normal">Value</th><th className="pb-2 font-normal">Status</th></tr></thead>
            <tbody>
              {holdings.map(h => (
                <tr key={h.id} className="border-t border-[#2A2A2A] text-white/80">
                  <td className="py-2.5">{formatDate(h.createdAt)}</td>
                  <td>{h.shares.toLocaleString('en-US', { maximumFractionDigits: 4 })}</td>
                  <td>{formatMoney(h.purchasePrice)}</td>
                  <td>{formatMoney(h.currentPrice)}</td>
                  <td>{formatMoney(h.value)}</td>
                  <td>{h.status === 'ACTIVE' ? 'Held' : 'Exited'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
      <Card className="p-5">
        <h2 className="text-lg font-medium text-white mb-4">Company documents</h2>
        <DocumentList documents={companyDocuments} empty="No documents for this company yet." />
      </Card>
    </div>
  );
}
