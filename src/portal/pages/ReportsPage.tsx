import { Link } from 'react-router-dom';
import { useData } from '../contexts/DataContext';
import { Card, Spinner, StatCard } from '../components/admin/ui';
import { formatMoney } from '../components/admin/format';
import DocumentList from '../components/DocumentList';

// Matches "Report", "Reports", "Statement", "Annual statements" and similar.
const REPORT_CATEGORY = /report|statement/i;

export default function ReportsPage() {
  const { portfolio, documents, isLoading } = useData();
  if ((isLoading.portfolio || isLoading.documents) && portfolio.length === 0 && documents.length === 0) return <Spinner />;

  const active = portfolio.filter(h => h.status === 'ACTIVE');
  const value = active.reduce((sum, h) => sum + h.value, 0);
  const cost = active.reduce((sum, h) => sum + h.shares * h.purchasePrice, 0);
  const reports = documents.filter(d => REPORT_CATEGORY.test(d.category));

  return (
    <div className="space-y-6 animate-fadeIn">
      <div>
        <h1 className="text-2xl font-semibold text-white">Reports</h1>
        <p className="text-white/50 mt-1">Your current position and the reports and statements TerraVest has issued to you.</p>
      </div>
      <div className="grid sm:grid-cols-3 gap-3">
        <StatCard label="Recorded value" value={formatMoney(value)} accent />
        <StatCard label="Purchase cost" value={formatMoney(cost)} />
        <StatCard label="Unrealized change" value={formatMoney(value - cost)} />
      </div>
      <p className="text-xs text-white/40">For tax and financial reporting, use the official statements below rather than these portal figures.</p>
      <Card className="p-5">
        <div className="flex justify-between gap-3 mb-4">
          <h2 className="text-lg text-white font-medium">Reports and statements</h2>
          <Link to="/portal/documents" className="text-[#8FB8A3] text-sm hover:underline">All documents</Link>
        </div>
        <DocumentList documents={reports} empty="No reports or statements have been issued yet. You will be notified when one is." showCompany />
      </Card>
    </div>
  );
}
