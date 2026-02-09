import { queueController } from '@/features/queue/controllers/queue.controller';

export const GET = queueController.listQueue;
export const POST = queueController.addToQueue;
