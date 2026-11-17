import { Router } from 'express';
import { createAuthenticationMiddleware } from '../../middleware/auth.middleware.js';
import { validateRequest } from '../../middleware/validation.middleware.js';
import { requireRoles } from '../../middleware/authorization.middleware.js';
import { NotificationController } from './notification.controller.js';
import { adminPushSchema, notificationIdParamsSchema } from './notification.schema.js';
/**
 * Phase 14: user-scoped notification operations backing the navbar. Every
 * route derives the recipient exclusively from the verified token; any
 * authenticated role may manage only its own rows.
 */
export const createNotificationRouter = (service, tokenVerifier) => {
    const router = Router();
    const controller = new NotificationController(service);
    const authenticate = createAuthenticationMiddleware(tokenVerifier);
    const withIdentity = [authenticate];
    router.get('/', ...withIdentity, controller.list);
    router.get('/unread-count', ...withIdentity, controller.unreadCount);
    router.post('/read-all', ...withIdentity, controller.markAllRead);
    router.patch('/:id/read', ...withIdentity, validateRequest({ params: notificationIdParamsSchema }), controller.markRead);

    // Admin manual push dispatch endpoint
    router.post('/admin-push', authenticate, requireRoles('ADMIN'), validateRequest({ body: adminPushSchema }), async (request, response, next) => {
        try {
            const { targetType, targetBatchId, targetAuthUserIds, title, body, type, materialId, actionRoute } = response.locals.validated.body;
            if (service.pushService) {
                const outcome = await service.pushService.sendPush({
                    targetType: targetType || 'ALL',
                    targetBatchId,
                    targetAuthUserIds,
                    title,
                    body,
                    type: type || 'ANNOUNCEMENT',
                    materialId,
                    actionRoute,
                });
                return response.status(200).json({ success: true, data: outcome });
            }
            response.status(200).json({ success: true, data: { sentCount: 0, message: 'Push service not configured.' } });
        } catch (error) {
            next(error);
        }
    });

    return router;
};
