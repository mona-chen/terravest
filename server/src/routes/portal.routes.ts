import { Router } from 'express';
import { updateMe } from '../controllers/auth.controller';
import {
  getDashboard,
  getPortfolio,
  getCompanies,
  getOpportunities,
  getCapitalCalls,
  getTaxDocuments,
  getCompliance,
} from '../controllers/portal.controller';
import { requireAuth, requireInvestor } from '../middleware/auth';
import { asyncHandler } from '../middleware/asyncHandler';
import { createInvestmentRequest, getMyInvestmentRequests } from '../controllers/investmentRequest.controller';
import { getInvestorPaymentConfiguration } from '../controllers/paymentConfiguration.controller';
import { investorListDocuments, investorDownloadDocument } from '../controllers/document.controller';
import { investorListConversations, investorGetConversation, investorStartConversation, investorReply } from '../controllers/conversation.controller';

const router = Router();

router.use(requireAuth, requireInvestor);

router.get('/dashboard', asyncHandler(getDashboard));
router.patch('/profile', asyncHandler(updateMe));
router.get('/portfolio', asyncHandler(getPortfolio));
router.get('/companies', asyncHandler(getCompanies));
router.get('/documents', asyncHandler(investorListDocuments));
router.get('/documents/:id/download', asyncHandler(investorDownloadDocument));
router.get('/conversations', asyncHandler(investorListConversations));
router.post('/conversations', asyncHandler(investorStartConversation));
router.get('/conversations/:id', asyncHandler(investorGetConversation));
router.post('/conversations/:id/messages', asyncHandler(investorReply));
router.get('/opportunities', asyncHandler(getOpportunities));
router.get('/investment-requests', asyncHandler(getMyInvestmentRequests));
router.post('/investment-requests', asyncHandler(createInvestmentRequest));
router.get('/capital-calls', asyncHandler(getCapitalCalls));
router.get('/payment-configuration', asyncHandler(getInvestorPaymentConfiguration));
router.get('/tax-documents', asyncHandler(getTaxDocuments));
router.get('/compliance', asyncHandler(getCompliance));

export default router;
