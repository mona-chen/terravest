import { Router } from 'express';
import {
  getDashboard,
  getUsers,
  getUser,
  updateUser,
  reviewInvestorEligibility,
  getPortfolios,
} from '../controllers/admin.controller';
import { requireAuth, requireAdmin } from '../middleware/auth';
import express from 'express';
import { asyncHandler } from '../middleware/asyncHandler';
import { adminListDocuments, adminUploadDocument, adminDownloadDocument, adminDeleteDocument, MAX_DOCUMENT_BYTES } from '../controllers/document.controller';
import { adminListConversations, adminGetConversation, adminStartConversation, adminReply } from '../controllers/conversation.controller';
import {
  listCompanies,
  createCompany,
  updateCompany,
  deleteCompany,
  listValuations,
  recordValuation,
  listOpportunities,
  createOpportunity,
  updateOpportunity,
  exitHolding,
  listAuditLog,
} from '../controllers/operations.controller';
import { getAllInvestmentRequests, reviewInvestmentRequest } from '../controllers/investmentRequest.controller';
import { getAdminCapitalCalls, createCapitalCall, confirmCapitalCallPayment } from '../controllers/capitalCallAdmin.controller';
import { getAdminPaymentConfigurations, createPaymentConfiguration, publishPaymentConfiguration } from '../controllers/paymentConfiguration.controller';

const router = Router();

router.use(requireAuth, requireAdmin);

router.get('/dashboard', asyncHandler(getDashboard));
router.get('/users', asyncHandler(getUsers));
router.get('/users/:id', asyncHandler(getUser));
router.patch('/users/:id', asyncHandler(updateUser));
router.post('/users/:id/eligibility-review', asyncHandler(reviewInvestorEligibility));
router.get('/companies', asyncHandler(listCompanies));
router.post('/companies', asyncHandler(createCompany));
router.patch('/companies/:id', asyncHandler(updateCompany));
router.delete('/companies/:id', asyncHandler(deleteCompany));
router.get('/companies/:id/valuations', asyncHandler(listValuations));
router.post('/companies/:id/valuations', asyncHandler(recordValuation));
router.get('/documents', asyncHandler(adminListDocuments));
router.post('/documents', express.raw({ type: () => true, limit: MAX_DOCUMENT_BYTES }), asyncHandler(adminUploadDocument));
router.get('/documents/:id/download', asyncHandler(adminDownloadDocument));
router.delete('/documents/:id', asyncHandler(adminDeleteDocument));
router.get('/conversations', asyncHandler(adminListConversations));
router.post('/conversations', asyncHandler(adminStartConversation));
router.get('/conversations/:id', asyncHandler(adminGetConversation));
router.post('/conversations/:id/messages', asyncHandler(adminReply));
router.get('/portfolios', asyncHandler(getPortfolios));
router.get('/opportunities', asyncHandler(listOpportunities));
router.post('/opportunities', asyncHandler(createOpportunity));
router.patch('/opportunities/:id', asyncHandler(updateOpportunity));
router.post('/holdings/:id/exit', asyncHandler(exitHolding));
router.get('/audit-log', asyncHandler(listAuditLog));
router.get('/investment-requests', asyncHandler(getAllInvestmentRequests));
router.patch('/investment-requests/:id', asyncHandler(reviewInvestmentRequest));
router.get('/capital-calls', asyncHandler(getAdminCapitalCalls));
router.post('/capital-calls', asyncHandler(createCapitalCall));
router.patch('/capital-calls/:id/paid', asyncHandler(confirmCapitalCallPayment));
router.get('/payment-configurations', asyncHandler(getAdminPaymentConfigurations));
router.post('/payment-configurations', asyncHandler(createPaymentConfiguration));
router.post('/payment-configurations/:id/publish', asyncHandler(publishPaymentConfiguration));

export default router;
