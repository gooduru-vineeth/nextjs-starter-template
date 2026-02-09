import { conversationController } from '@/features/conversations/controllers/conversation.controller';

export const GET = conversationController.getConversation;
export const PATCH = conversationController.updateConversation;
export const DELETE = conversationController.deleteConversation;
