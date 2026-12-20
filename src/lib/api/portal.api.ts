import { apiClient } from './client';
import { ENDPOINTS } from './endpoints';
import type { PortalDocument } from './documents.api';
import type {
  DashboardData,
  PortfolioHolding,
  Company,
  Opportunity,
  CapitalCall,
  InvestmentRequest,
} from './types';

export interface ComplianceData {
  emailConfirmedAt: string | null;
  eligibilityStatus: 'PENDING' | 'APPROVED' | 'REJECTED';
  eligibilityReviewedAt: string | null;
}

export const portalApi = {
  getDashboard: () =>
    apiClient.get<DashboardData>(ENDPOINTS.PORTAL.DASHBOARD),

  getPortfolio: () =>
    apiClient.get<PortfolioHolding[]>(ENDPOINTS.PORTAL.PORTFOLIO),

  getCompanies: () =>
    apiClient.get<Company[]>(ENDPOINTS.PORTAL.COMPANIES),

  getDocuments: () =>
    apiClient.get<PortalDocument[]>(ENDPOINTS.PORTAL.DOCUMENTS),

  getOpportunities: () =>
    apiClient.get<Opportunity[]>(ENDPOINTS.PORTAL.OPPORTUNITIES),

  getInvestmentRequests: () => apiClient.get<InvestmentRequest[]>('/portal/investment-requests'),
  createInvestmentRequest: (data: { opportunityId: string; amount: number }) =>
    apiClient.post<InvestmentRequest>('/portal/investment-requests', data),

  getCapitalCalls: () =>
    apiClient.get<CapitalCall[]>(ENDPOINTS.PORTAL.CAPITAL_CALLS),
  getPaymentConfiguration: () =>
    apiClient.get<{ contactEmail: string; contactPhone: string; settlementCurrency: string; instructions: string; approvedAt: string } | null>('/portal/payment-configuration'),

  getTaxDocuments: () =>
    apiClient.get<PortalDocument[]>(ENDPOINTS.PORTAL.TAX_DOCUMENTS),

  getCompliance: () =>
    apiClient.get<ComplianceData>(ENDPOINTS.PORTAL.COMPLIANCE),

};
