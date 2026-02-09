import { queueController } from '@/features/queue/controllers/queue.controller';

export const DELETE = queueController.removeFromQueue;
export const PUT = queueController.reorderQueue;
