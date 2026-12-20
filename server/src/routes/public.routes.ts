import { Router } from 'express';
import { getPublicContact } from '../controllers/paymentConfiguration.controller';
import { asyncHandler } from '../middleware/asyncHandler';

const router = Router();
router.get('/contact', asyncHandler(getPublicContact));
export default router;
