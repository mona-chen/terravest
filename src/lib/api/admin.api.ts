import { apiClient } from './client';
import { ENDPOINTS } from './endpoints';
import type { User, Company, Document, InvestmentRequest, CapitalCall } from './types';

export interface AdminCapitalCall extends CapitalCall {
  investorId: string;
  investor: { email: string; user: { name: string | null } };
  paymentReference?: string | null;
  verifiedById?: string | null;
}

export interface PaymentConfiguration {
  id: string;
  contactEmail: string;
  contactPhone: string;
  settlementCurrency: string;
  instructions: string;
  paymentApproverId: string;
  status: 'DRAFT' | 'PUBLISHED' | 'RETIRED';
  createdById: string;
  approvedById?: string | null;
  approvedAt?: string | null;
  createdAt: string;
  createdBy?: { name?: string | null; email: string };
  approvedBy?: { name?: string | null; email: string } | null;
  paymentApprover?: { name?: string | null; email: string };
}

export interface AdminUser extends User {
  createdAt?: string;
  emailVerifiedAt?: string | null;
  investors: { id: string; eligibilityStatus: 'PENDING' | 'APPROVED' | 'REJECTED'; eligibilityEvidenceRef?: string | null }[];
}

export interface AdminDashboardData {
  attention: {
    registrationsToReview: number;
    registrationsUnconfirmed: number;
    newRequests: { count: number; amount: number };
    awaitingFunds: { count: number; amount: number };
    capitalCallsOutstanding: { count: number; amount: number; overdue: number };
    unreadMessages: { messages: number; conversations: number };
    email: { failed: number; stuck: number; configured: boolean };
  };
  totals: {
    activeInvestors: number;
    companies: number;
    recordedHoldingValue: number;
    fundedTotal: number;
    fundedCount: number;
    fundedLast30Days: number;
  };
  openOpportunities: {
    id: string;
    title: string;
    companyName: string;
    targetAmount: number;
    raisedAmount: number;
    closesAt: string | null;
    openRequests: number;
  }[];
  recentActivity: { id: string; action: string; entityType: string; createdAt: string; actor: string }[];
}

export interface AdminPortfolio {
  id: string;
  userId: string;
  email: string;
  name: string;
  totalInvested: number;
  totalValue: number;
  holdingsCount: number;
  status: 'ACTIVE' | 'PENDING' | 'EXITED';
  holdings: {
    id: string;
    status: 'ACTIVE' | 'PENDING' | 'EXITED';
    createdAt: string;
    exitedAt?: string | null;
    shares: number;
    purchasePrice: number;
    currentPrice: number;
    value: number;
    company: Company;
  }[];
}

export interface AdminOpportunity {
  id: string;
  companyId: string;
  title: string;
  description: string;
  terms: string;
  riskDisclosure: string;
  company: Company;
  targetAmount: number;
  raisedAmount: number;
  minimumInvestment: number;
  maxInvestment: number | null;
  unitPrice: number;
  closesAt: string | null;
  status: 'OPEN' | 'CLOSED';
  createdAt: string;
  _count?: { investmentRequests: number };
}

export interface OpportunityInput {
  companyId?: string;
  title?: string;
  description?: string;
  terms?: string;
  riskDisclosure?: string;
  targetAmount?: number;
  minimumInvestment?: number;
  maxInvestment?: number | null;
  unitPrice?: number;
  closesAt?: string | null;
  status?: 'OPEN' | 'CLOSED';
}

export interface AdminCompany {
  id: string;
  name: string;
  description: string;
  sector: string;
  founded: string;
  headquarters: string;
  website: string | null;
  valuation: number;
  revenue: number;
  employees: number;
  createdAt: string;
  _count?: { portfolioHoldings: number; opportunities: number };
  latestValuation: { pricePerUnit: number; effectiveDate: string } | null;
}

export interface CompanyInput {
  name?: string;
  description?: string;
  sector?: string;
  founded?: string;
  headquarters?: string;
  website?: string | null;
  valuation?: number;
  revenue?: number;
  employees?: number;
}

export interface Valuation {
  id: string;
  companyId: string;
  pricePerUnit: number;
  effectiveDate: string;
  note: string;
  createdAt: string;
  recordedBy?: { name: string | null; email: string };
  revaluedHoldings?: number;
}

export interface AuditEntry {
  id: string;
  action: string;
  entityType: string;
  entityId: string;
  details: Record<string, unknown>;
  createdAt: string;
  actor: { name: string | null; email: string } | null;
}

export const adminApi = {
  getDashboard: () =>
    apiClient.get<AdminDashboardData>(ENDPOINTS.ADMIN.DASHBOARD),

  getUsers: () =>
    apiClient.get<AdminUser[]>(ENDPOINTS.ADMIN.USERS),

  getUser: (id: string) =>
    apiClient.get<User>(`${ENDPOINTS.ADMIN.USERS}/${id}`),

  updateUser: (id: string, data: Partial<User>) =>
    apiClient.patch<AdminUser>(`${ENDPOINTS.ADMIN.USERS}/${id}`, data),

  reviewInvestorEligibility: (id: string, data: { decision: 'APPROVED' | 'REJECTED'; evidenceReference: string; note: string; attested: true }) =>
    apiClient.post<AdminUser>(`${ENDPOINTS.ADMIN.USERS}/${id}/eligibility-review`, data),

  getCompanies: () =>
    apiClient.get<AdminCompany[]>(ENDPOINTS.ADMIN.COMPANIES),

  createCompany: (data: CompanyInput) =>
    apiClient.post<AdminCompany>(ENDPOINTS.ADMIN.COMPANIES, data),

  updateCompany: (id: string, data: CompanyInput) =>
    apiClient.patch<AdminCompany>(`${ENDPOINTS.ADMIN.COMPANIES}/${id}`, data),

  getValuations: (companyId: string) =>
    apiClient.get<Valuation[]>(`${ENDPOINTS.ADMIN.COMPANIES}/${companyId}/valuations`),

  recordValuation: (companyId: string, data: { pricePerUnit: number; effectiveDate: string; note: string }) =>
    apiClient.post<Valuation>(`${ENDPOINTS.ADMIN.COMPANIES}/${companyId}/valuations`, data),

  createOpportunity: (data: OpportunityInput) =>
    apiClient.post<AdminOpportunity>(ENDPOINTS.ADMIN.OPPORTUNITIES, data),

  updateOpportunity: (id: string, data: OpportunityInput) =>
    apiClient.patch<AdminOpportunity>(`${ENDPOINTS.ADMIN.OPPORTUNITIES}/${id}`, data),

  exitHolding: (id: string, note: string) =>
    apiClient.post<unknown>(`/admin/holdings/${id}/exit`, { note }),

  getAuditLog: (params: { entityType?: string; entityId?: string; limit?: number } = {}) =>
    apiClient.get<AuditEntry[]>('/admin/audit-log', { params }),

  deleteCompany: (id: string) =>
    apiClient.delete<void>(`${ENDPOINTS.ADMIN.COMPANIES}/${id}`),

  getDocuments: () =>
    apiClient.get<Document[]>(ENDPOINTS.ADMIN.DOCUMENTS),

  createDocument: (data: Partial<Document>) =>
    apiClient.post<Document>(ENDPOINTS.ADMIN.DOCUMENTS, data),

  deleteDocument: (id: string) =>
    apiClient.delete<void>(`${ENDPOINTS.ADMIN.DOCUMENTS}/${id}`),

  getPortfolios: () =>
    apiClient.get<AdminPortfolio[]>(ENDPOINTS.ADMIN.PORTFOLIOS),

  getOpportunities: () =>
    apiClient.get<AdminOpportunity[]>(ENDPOINTS.ADMIN.OPPORTUNITIES),

  getInvestmentRequests: () => apiClient.get<InvestmentRequest[]>('/admin/investment-requests'),
  reviewInvestmentRequest: (id: string, data: { status: 'CONTACTED' | 'DECLINED' | 'FUNDED'; paymentReference?: string }) =>
    apiClient.patch<InvestmentRequest>(`/admin/investment-requests/${id}`, data),

  getCapitalCalls: () => apiClient.get<AdminCapitalCall[]>('/admin/capital-calls'),
  getPaymentConfigurations: () => apiClient.get<PaymentConfiguration[]>('/admin/payment-configurations'),
  createPaymentConfiguration: (data: { contactEmail: string; contactPhone: string; settlementCurrency: string; instructions: string; paymentApproverId: string }) =>
    apiClient.post<PaymentConfiguration>('/admin/payment-configurations', data),
  publishPaymentConfiguration: (id: string) =>
    apiClient.post<PaymentConfiguration>(`/admin/payment-configurations/${id}/publish`, { attested: true }),
  createCapitalCall: (data: { investorId: string; title: string; description: string; amount: number; dueDate: string }) =>
    apiClient.post<AdminCapitalCall>('/admin/capital-calls', data),
  confirmCapitalCallPayment: (id: string, paymentReference: string) =>
    apiClient.patch<AdminCapitalCall>(`/admin/capital-calls/${id}/paid`, { paymentReference }),

};
