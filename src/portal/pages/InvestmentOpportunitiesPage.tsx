import { useState } from 'react';
import { portalApi } from '@/lib/api';
import type { Opportunity } from '@/lib/api/types';
import { 
  Search, 
  Filter, 
  ArrowUpRight, 
  TrendingUp,
  Building2,
  MapPin,
  DollarSign,
  CheckCircle2,
  X,
  Eye
} from 'lucide-react';
import { useData } from '../contexts/DataContext';
import { Spinner, StatCard } from '../components/admin/ui';
import { formatMoney as formatCurrency, getErrorMessage } from '../components/admin/format';

const REQUEST_STATUS: Record<string, string> = {
  PENDING: 'Awaiting team review',
  CONTACTED: 'Team contacted you · send funds as instructed',
  FUNDED: 'Funded · added to your portfolio',
  DECLINED: 'Closed by the team',
};

export default function InvestmentOpportunitiesPage() {
  const { opportunities, investmentRequests: requests, isLoading, refreshData } = useData();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSector, setSelectedSector] = useState('All');
  const [selectedStatus, setSelectedStatus] = useState('All');
  const [showFilters, setShowFilters] = useState(false);
  const [selectedOpportunity, setSelectedOpportunity] = useState<Opportunity | null>(null);
  const [showInvestModal, setShowInvestModal] = useState(false);
  const [investmentAmount, setInvestmentAmount] = useState('');
  const [investmentSuccess, setInvestmentSuccess] = useState(false);
  const [requestError, setRequestError] = useState('');
  const [riskAcknowledged, setRiskAcknowledged] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const oppList = opportunities;
  const sectors = ['All', ...Array.from(new Set(oppList.map(o => o.company?.sector).filter(Boolean)))];
  const stages = ['All', 'Open', 'Closed'];

  // The server decides whether an offering takes requests (status and closing date).
  const mapStatus = (opp: Opportunity) => (opp.isAcceptingRequests ? 'open' : 'closed');
  const activeRequestFor = (opp: Opportunity) => requests.find(r => r.opportunityId === opp.id && (r.status === 'PENDING' || r.status === 'CONTACTED'));

  const filteredOpportunities = oppList.filter(opp => {
    const title = opp.title || '';
    const sector = opp?.company?.sector || '';
    const matchesSearch = title.toLowerCase().includes(searchQuery.toLowerCase()) || 
                         sector.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         (opp.description || '').toLowerCase().includes(searchQuery.toLowerCase());
    const matchesSector = selectedSector === 'All' || sector === selectedSector;
    const status = mapStatus(opp);
    const matchesStage = selectedStatus === 'All' || status === selectedStatus.toLowerCase();
    return matchesSearch && matchesSector && matchesStage;
  });

  const handleInvest = async () => {
    const amount = Number(investmentAmount);
    if (!selectedOpportunity || !Number.isFinite(amount) || amount < selectedOpportunity.minInvestment ||
      (selectedOpportunity.maxInvestment && amount > selectedOpportunity.maxInvestment)) {
      setRequestError('Enter an amount within this opportunity’s investment limits.');
      return;
    }
    setIsSubmitting(true);
    setRequestError('');
    try {
      await portalApi.createInvestmentRequest({ opportunityId: selectedOpportunity.id, amount });
      setInvestmentSuccess(true);
      void refreshData();
    } catch (error) {
      setRequestError(getErrorMessage(error, 'Request could not be saved. Please try again.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const openInvestModal = (opportunity: Opportunity) => {
    setSelectedOpportunity(opportunity);
    setInvestmentAmount(String(opportunity.minInvestment || 0));
    setRequestError('');
    setRiskAcknowledged(false);
    setInvestmentSuccess(false);
    setShowInvestModal(true);
  };

  const openViewDetails = (opportunity: Opportunity) => {
    setSelectedOpportunity(opportunity);
  };

  if (isLoading.opportunities && oppList.length === 0) return <Spinner />;

  return (
    <div className="space-y-6 animate-fadeIn">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-white mb-1">Investment Opportunities</h1>
          <p className="text-white/50">Explore opportunities and request a conversation with our team</p>
        </div>
      </div>

      {requestError && <p role="alert" className="text-sm text-red-400">{requestError}</p>}
      {requests.length > 0 && (
        <section className="bg-[#141414] border border-[#2A2A2A] rounded-xl p-5" aria-label="Your requests">
          <h2 className="text-lg font-medium text-white mb-3">Your requests</h2>
          <div className="space-y-2">
            {requests.map(request => <div key={request.id} className="flex justify-between gap-4 text-sm text-white/70">
              <span>{request.opportunity?.title || opportunities.find(o => o.id === request.opportunityId)?.title || 'Opportunity'} · {formatCurrency(request.amount)}</span>
              <span className={request.status === 'CONTACTED' ? 'text-[#8FB8A3]' : ''}>{REQUEST_STATUS[request.status]}</span>
            </div>)}
          </div>
        </section>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">
        <StatCard label="Open for requests" value={oppList.filter(o => mapStatus(o) === 'open').length} accent />
        <StatCard label="Your requests in progress" value={requests.filter(r => r.status === 'PENDING' || r.status === 'CONTACTED').length} />
        <StatCard label="How payment works" value="Manual, after review" hint="You never pay through the portal" />
      </div>

      <div className="bg-[#141414] border border-[#2A2A2A] rounded-xl p-4">
        <div className="flex flex-col lg:flex-row gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-white/30" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search opportunities..."
              className="w-full bg-[#1A1A1A] border border-[#2A2A2A] rounded-lg pl-12 pr-4 py-2.5 text-white placeholder-white/30 focus:border-[#8FB8A3] transition-colors"
            />
          </div>

          <button
            onClick={() => setShowFilters(!showFilters)}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-lg border transition-colors ${
              showFilters 
                ? 'bg-[#8FB8A3]/10 border-[#8FB8A3] text-[#8FB8A3]' 
                : 'bg-[#1A1A1A] border-[#2A2A2A] text-white/70 hover:text-white'
            }`}
          >
            <Filter className="w-4 h-4" />
            <span className="text-sm">Filters</span>
          </button>
        </div>

        {showFilters && (
          <div className="mt-4 pt-4 border-t border-[#2A2A2A] grid sm:grid-cols-2 gap-4 animate-slideUp">
            <div>
              <label className="block text-sm text-white/50 mb-2">Sector</label>
              <select
                value={selectedSector}
                onChange={(e) => setSelectedSector(e.target.value)}
                aria-label="Sector"
                className="w-full bg-[#1A1A1A] border border-[#2A2A2A] rounded-lg px-4 py-2.5 text-white focus:border-[#8FB8A3] transition-colors"
              >
                {sectors.map((sector: string) => (
                  <option key={sector} value={sector}>{sector}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm text-white/50 mb-2">Status</label>
              <select
                value={selectedStatus}
                onChange={(e) => setSelectedStatus(e.target.value)}
                aria-label="Status"
                className="w-full bg-[#1A1A1A] border border-[#2A2A2A] rounded-lg px-4 py-2.5 text-white focus:border-[#8FB8A3] transition-colors"
              >
                {stages.map(stage => (
                  <option key={stage} value={stage}>{stage}</option>
                ))}
              </select>
            </div>
          </div>
        )}
      </div>

      <div className="grid lg:grid-cols-2 xl:grid-cols-3 gap-6">
        {filteredOpportunities.map(opp => {
          const progress = opp.targetAmount > 0 ? ((opp.raisedAmount || 0) / opp.targetAmount) * 100 : 0;
          const status = mapStatus(opp);
          return (
            <div 
              key={opp.id} 
              className="bg-[#141414] border border-[#2A2A2A] rounded-xl overflow-hidden card-hover group"
            >
              <div className="relative h-48 overflow-hidden">
                <img 
                  src={`/sectors/${(opp.company?.sector || 'general').toLowerCase()}.jpg`}
                  alt={opp.title}
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                  onError={(e) => { (e.target as HTMLImageElement).src = '/sectors/energy.jpg'; }}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#141414] to-transparent" />
                <div className="absolute top-4 left-4 flex gap-2">
                  <span className="px-2 py-1 bg-black/60 backdrop-blur-sm rounded text-xs text-white/80">{opp.company?.sector || 'Sector'}</span>
                </div>
                <div className="absolute top-4 right-4">
                  <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                    status === 'open' ? 'bg-green-500/20 text-green-400' :
                    status === 'closed' ? 'bg-white/10 text-white/60' :
                    'bg-gray-500/20 text-gray-400'
                  }`}>
                    {status.charAt(0).toUpperCase() + status.slice(1)}
                  </span>
                </div>
              </div>

              <div className="p-5">
                <div className="flex items-center gap-2 text-sm text-white/50 mb-2">
                  <Building2 className="w-4 h-4" />
                  <span>{opp.company?.sector || 'Sector'}</span>
                  <span className="mx-1">•</span>
                  <MapPin className="w-4 h-4" />
                  <span className="truncate">{opp.company?.headquarters || 'Location'}</span>
                </div>

                <h3 className="text-lg font-medium text-white mb-2">{opp.title}</h3>
                <p className="text-sm text-white/50 mb-4 line-clamp-2">{opp.description}</p>

                <div className="mb-4">
                  <div className="flex items-center justify-between text-sm mb-2">
                    <span className="text-white/50">Raised</span>
                    <span className="text-white">{formatCurrency(opp.raisedAmount || 0)} of {formatCurrency(opp.targetAmount || 0)}</span>
                  </div>
                  <div className="h-2 bg-[#2A2A2A] rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-gradient-to-r from-[#8FB8A3] to-[#7BA391] rounded-full transition-all duration-500"
                      style={{ width: `${Math.min(progress, 100)}%` }}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-4 mb-4 py-4 border-t border-b border-[#2A2A2A]">
                  <div>
                    <p className="text-xs text-white/40 mb-1">Min. Investment</p>
                    <p className="text-sm font-medium text-white">{formatCurrency(opp.minInvestment || 0)}</p>
                  </div>
                  <div>
                    <p className="text-xs text-white/40 mb-1">Max. Investment</p>
                    <p className="text-sm font-medium text-white">{opp.maxInvestment ? formatCurrency(opp.maxInvestment) : 'No max'}</p>
                  </div>
                  <div>
                    <p className="text-xs text-white/40 mb-1">Closes</p>
                    <p className="text-sm font-medium text-white">{opp.closesAt ? new Date(opp.closesAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : 'Open-ended'}</p>
                  </div>
                </div>

                <div className="flex gap-3">
                  <button 
                    onClick={() => openInvestModal(opp)}
                    disabled={status !== 'open' || Boolean(activeRequestFor(opp))}
                    className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-[#8FB8A3] text-[#0A0A0A] rounded-lg font-medium hover:bg-[#7BA391] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <TrendingUp className="w-4 h-4" />
                    {activeRequestFor(opp) ? 'Request in progress' : status === 'open' ? 'Request review' : 'Closed'}
                  </button>
                  <button 
                    onClick={() => openViewDetails(opp)}
                    className="flex items-center justify-center gap-2 px-4 py-2.5 bg-[#1A1A1A] border border-[#2A2A2A] rounded-lg text-white/70 hover:text-white hover:border-[#8FB8A3] transition-colors"
                  >
                    <Eye className="w-4 h-4" />
                    View Details
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {filteredOpportunities.length === 0 && (
        <div className="text-center py-16">
          <div className="w-16 h-16 bg-[#1A1A1A] rounded-full flex items-center justify-center mx-auto mb-4">
            <Search className="w-8 h-8 text-white/30" />
          </div>
          <h3 className="text-lg font-medium text-white mb-2">No opportunities found</h3>
          <p className="text-white/50">Try adjusting your search or filters</p>
        </div>
      )}

      {selectedOpportunity && !showInvestModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={() => setSelectedOpportunity(null)} />
          <div role="dialog" aria-modal="true" aria-label="Opportunity details" className="relative bg-[#141414] border border-[#2A2A2A] rounded-xl w-full max-w-lg p-6 animate-fadeIn max-h-[90vh] overflow-y-auto">
            <button onClick={() => setSelectedOpportunity(null)} aria-label="Close" className="absolute top-4 right-4 text-white/40 hover:text-white">
              <X className="w-5 h-5" />
            </button>
            <p className="text-sm text-white/50 mb-1">{selectedOpportunity.company?.name} · {selectedOpportunity.company?.sector}</p>
            <h3 className="text-xl font-semibold text-white mb-4">{selectedOpportunity.title}</h3>
            <div className="grid grid-cols-2 gap-3 mb-5 text-sm">
              <div><p className="text-white/40">Minimum</p><p className="text-white">{formatCurrency(selectedOpportunity.minInvestment || 0)}</p></div>
              <div><p className="text-white/40">Maximum</p><p className="text-white">{selectedOpportunity.maxInvestment ? formatCurrency(selectedOpportunity.maxInvestment) : 'No max'}</p></div>
              <div><p className="text-white/40">Unit price</p><p className="text-white">${Number(selectedOpportunity.unitPrice || 1).toLocaleString('en-US', { maximumFractionDigits: 4 })}</p></div>
              <div><p className="text-white/40">Closes</p><p className="text-white">{selectedOpportunity.closesAt ? new Date(selectedOpportunity.closesAt).toLocaleDateString() : 'Open-ended'}</p></div>
            </div>
            {selectedOpportunity.description && <section className="mb-4"><h4 className="text-sm text-white/60 mb-1">About</h4><p className="text-sm text-white/80 whitespace-pre-line">{selectedOpportunity.description}</p></section>}
            <section className="mb-4"><h4 className="text-sm text-white/60 mb-1">Terms</h4><p className="text-sm text-white/80 whitespace-pre-line">{selectedOpportunity.terms || 'The team will share the full terms with you directly.'}</p></section>
            {selectedOpportunity.riskDisclosure && <section className="p-3 rounded-lg bg-yellow-500/5 border border-yellow-500/20"><h4 className="text-sm text-yellow-300/90 mb-1">Risks</h4><p className="text-sm text-white/70 whitespace-pre-line">{selectedOpportunity.riskDisclosure}</p></section>}
          </div>
        </div>
      )}

      {showInvestModal && selectedOpportunity && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={() => { setShowInvestModal(false); setSelectedOpportunity(null); }} />
          <div role="dialog" aria-modal="true" aria-label="Request review" className="relative bg-[#141414] border border-[#2A2A2A] rounded-xl w-full max-w-md p-6 animate-fadeIn max-h-[90vh] overflow-y-auto">
            <button onClick={() => { setShowInvestModal(false); setSelectedOpportunity(null); }} aria-label="Close" className="absolute top-4 right-4 text-white/40 hover:text-white">
              <X className="w-5 h-5" />
            </button>
            
            {investmentSuccess ? (
              <div className="text-center py-8">
                <div className="w-16 h-16 bg-green-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
                  <CheckCircle2 className="w-8 h-8 text-green-400" />
                </div>
                <h3 className="text-xl font-semibold text-white mb-2">Request received</h3>
                <p className="text-white/50">Our team will review your request and contact you. No payment has been made or investment allocated.</p>
                <button onClick={() => { setShowInvestModal(false); setSelectedOpportunity(null); setInvestmentSuccess(false); }} className="mt-6 px-4 py-2 bg-[#8FB8A3] text-black rounded-lg">Done</button>
              </div>
            ) : (
              <>
                <h3 className="text-xl font-semibold text-white mb-2">Request review: {selectedOpportunity.title}</h3>
                <p className="text-sm text-white/50 mb-4">This records your interest. The team will contact you about eligibility, documents, and manual payment instructions.</p>
                {requestError && <p role="alert" className="text-sm text-red-400 mb-3">{requestError}</p>}
                <div className="space-y-4">
                  <div>
                    <label htmlFor="investment-amount" className="block text-sm text-white/50 mb-2">Investment amount (USD)</label>
                    <div className="relative">
                      <DollarSign className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-white/30" />
                      <input
                        id="investment-amount"
                        type="number"
                        min={selectedOpportunity.minInvestment}
                        max={selectedOpportunity.maxInvestment || undefined}
                        step="0.01"
                        value={investmentAmount}
                        onChange={(e) => setInvestmentAmount(e.target.value)}
                        className="w-full bg-[#1A1A1A] border border-[#2A2A2A] rounded-lg pl-12 pr-4 py-3 text-white placeholder-white/30 focus:border-[#8FB8A3] transition-colors"
                        placeholder="Enter amount"
                      />
                    </div>
                    <p className="text-xs text-white/40 mt-2">Between {formatCurrency(selectedOpportunity.minInvestment || 0)} and {selectedOpportunity.maxInvestment ? formatCurrency(selectedOpportunity.maxInvestment) : 'no maximum'}.</p>
                  </div>
                  {selectedOpportunity.riskDisclosure && (
                    <div className="p-3 rounded-lg bg-yellow-500/5 border border-yellow-500/20 max-h-40 overflow-y-auto">
                      <p className="text-xs text-yellow-300/90 mb-1">Risks</p>
                      <p className="text-xs text-white/70 whitespace-pre-line">{selectedOpportunity.riskDisclosure}</p>
                    </div>
                  )}
                  <label className="flex items-start gap-2 text-sm text-white/70">
                    <input type="checkbox" checked={riskAcknowledged} onChange={e => setRiskAcknowledged(e.target.checked)} className="mt-1 accent-[#8FB8A3]" />
                    <span>I have read the terms and risks. I understand this is a request, not a commitment, and that the team will contact me before any payment.</span>
                  </label>
                  <button 
                    onClick={handleInvest}
                    disabled={isSubmitting || !riskAcknowledged}
                    className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-[#8FB8A3] text-[#0A0A0A] rounded-lg font-medium hover:bg-[#7BA391] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <ArrowUpRight className="w-4 h-4" />
                    {isSubmitting ? 'Saving…' : 'Submit request'}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
