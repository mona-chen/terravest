import { Router } from 'express';
import prisma from '../config/database';
import { healthController } from '../controllers/health.controller';

export const healthRouter = Router();
healthRouter.get('/api/health', healthController);
healthRouter.get('/api/ready', async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.status(200).json({ status: 'ready' });
  } catch {
    res.status(503).json({ status: 'unavailable' });
  }
});

export default healthRouter;
