import { createContext, useContext, useState, useCallback, useEffect, type ReactNode } from 'react';
import { portalApi } from '@/lib/api';
import { useAuth } from './AuthContext';
import type { PortalDocument } from '@/lib/api/documents.api';
import type { Company, PortfolioHolding, Opportunity, CapitalCall, InvestmentRequest } from '@/lib/api/types';
import type { ComplianceData } from '@/lib/api/portal.api';

// Investor portal data. Notifications and messages live in NotificationsContext
// and the inbox pages, because admins use them too.

type DataKey = 'documents' | 'companies' | 'portfolio' | 'opportunities' | 'capitalCalls' | 'taxDocuments' | 'compliance' | 'investmentRequests';

interface DataContextType {
  documents: PortalDocument[];
  companies: Company[];
  portfolio: PortfolioHolding[];
  opportunities: Opportunity[];
  capitalCalls: CapitalCall[];
  taxDocuments: PortalDocument[];
  compliance: ComplianceData | null;
  investmentRequests: InvestmentRequest[];
  isLoading: Record<DataKey, boolean>;
  refreshData: () => Promise<void>;
}

const DataContext = createContext<DataContextType | undefined>(undefined);

const allLoading = (value: boolean): Record<DataKey, boolean> => ({
  documents: value, companies: value, portfolio: value, opportunities: value,
  capitalCalls: value, taxDocuments: value, compliance: value, investmentRequests: value,
});

export function DataProvider({ children }: { children: ReactNode }) {
  const { isAuthenticated, user } = useAuth();
  // Only investors load this data; admins have their own API and screens.
  const isInvestor = isAuthenticated && user?.role === 'INVESTOR';
  const [documents, setDocuments] = useState<PortalDocument[]>([]);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [portfolio, setPortfolio] = useState<PortfolioHolding[]>([]);
  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);
  const [capitalCalls, setCapitalCalls] = useState<CapitalCall[]>([]);
  const [taxDocuments, setTaxDocuments] = useState<PortalDocument[]>([]);
  const [compliance, setCompliance] = useState<ComplianceData | null>(null);
  const [investmentRequests, setInvestmentRequests] = useState<InvestmentRequest[]>([]);
  const [isLoading, setIsLoading] = useState(allLoading(false));

  const fetchData = useCallback(async () => {
    setIsLoading(allLoading(true));
    try {
      const [docsRes, compRes, portRes, oppRes, ccRes, taxRes, complianceRes, reqRes] = await Promise.allSettled([
        portalApi.getDocuments(),
        portalApi.getCompanies(),
        portalApi.getPortfolio(),
        portalApi.getOpportunities(),
        portalApi.getCapitalCalls(),
        portalApi.getTaxDocuments(),
        portalApi.getCompliance(),
        portalApi.getInvestmentRequests(),
      ]);
      if (docsRes.status === 'fulfilled') setDocuments(docsRes.value);
      if (compRes.status === 'fulfilled') setCompanies(compRes.value);
      if (portRes.status === 'fulfilled') setPortfolio(portRes.value);
      if (oppRes.status === 'fulfilled') setOpportunities(oppRes.value);
      if (ccRes.status === 'fulfilled') setCapitalCalls(ccRes.value);
      if (taxRes.status === 'fulfilled') setTaxDocuments(taxRes.value);
      if (complianceRes.status === 'fulfilled') setCompliance(complianceRes.value);
      if (reqRes.status === 'fulfilled') setInvestmentRequests(reqRes.value);
    } finally {
      setIsLoading(allLoading(false));
    }
  }, []);

  useEffect(() => {
    if (!isInvestor) return;
    const timer = setTimeout(fetchData, 0);
    return () => clearTimeout(timer);
  }, [isInvestor, fetchData]);

  return (
    <DataContext.Provider
      value={{ documents, companies, portfolio, opportunities, capitalCalls, taxDocuments, compliance, investmentRequests, isLoading, refreshData: fetchData }}
    >
      {children}
    </DataContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useData() {
  const context = useContext(DataContext);
  if (context === undefined) {
    throw new Error('useData must be used within a DataProvider');
  }
  return context;
}
