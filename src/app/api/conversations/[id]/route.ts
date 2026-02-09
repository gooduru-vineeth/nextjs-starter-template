import { conversationController } from '@/features/conversations/controllers/conversation.controller';

export const GET = conversationController.getById;
export const PATCH = conversationController.update;
export const DELETE = conversationController.remove;
