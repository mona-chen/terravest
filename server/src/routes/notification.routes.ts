import { Router } from 'express';
import { requireAuth, requireRole } from '../middleware/auth';
import { asyncHandler } from '../middleware/asyncHandler';
import { listNotifications, unreadSummary, markRead, markAllRead, deleteNotification } from '../controllers/notification.controller';

// Notifications belong to the signed-in user, whatever their role.
const router = Router();
router.use(requireAuth, requireRole('ADMIN', 'INVESTOR'));
router.get('/', asyncHandler(listNotifications));
router.get('/unread', asyncHandler(unreadSummary));
router.post('/read-all', asyncHandler(markAllRead));
router.patch('/:id/read', asyncHandler(markRead));
router.delete('/:id', asyncHandler(deleteNotification));
export default router;
