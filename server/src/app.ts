import express from 'express';
import helmet from 'helmet';
import corsMiddleware from './middleware/cors';
import { errorHandler } from './middleware/errorHandler';
import { generalLimiter } from './middleware/rateLimit';
import { healthRouter } from './routes/health.routes';
import authRoutes from './routes/auth.routes';
import portalRoutes from './routes/portal.routes';
import adminRoutes from './routes/admin.routes';
import publicRoutes from './routes/public.routes';
import notificationRoutes from './routes/notification.routes';
import { requestIdMiddleware } from './middleware/requestId';

const app = express();

// nginx in the same container is one proxy hop. Add one per proxy in front of it
// (Railway's edge, a load balancer) via TRUST_PROXY_HOPS, or every client shares the
// proxy's IP and the rate limiters apply to all users at once. Never set it higher
// than the real number of proxies: clients could then spoof their IP.
app.set('trust proxy', Number.parseInt(process.env.TRUST_PROXY_HOPS ?? '1', 10));

app.use(helmet());
app.use(requestIdMiddleware);
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(corsMiddleware);

app.use(healthRouter);
app.use('/api/public', publicRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/portal', generalLimiter, portalRoutes);
app.use('/api/admin', generalLimiter, adminRoutes);
app.use('/api/notifications', generalLimiter, notificationRoutes);

app.use(errorHandler);

export default app;
