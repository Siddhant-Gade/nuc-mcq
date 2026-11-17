import { z } from 'zod';
export const notificationIdParamsSchema = z.object({
    id: z.uuid('Notification ID must be a UUID.'),
});
export const adminPushSchema = z.object({
    targetType: z.enum(['ALL', 'BATCH', 'INDIVIDUAL']).optional(),
    targetBatchId: z.string().trim().min(1).max(100).optional(),
    targetAuthUserIds: z.array(z.uuid()).max(1000).optional(),
    title: z.string().trim().min(1).max(200),
    body: z.string().trim().min(1).max(2000),
    type: z.string().trim().min(1).max(50).optional(),
    materialId: z.string().trim().max(100).nullish(),
    actionRoute: z.string().trim().max(500).nullish(),
});
