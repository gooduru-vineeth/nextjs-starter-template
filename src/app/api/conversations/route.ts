import { conversationController } from '@/features/conversations/controllers/conversation.controller';

export const POST = conversationController.createConversation;
export const GET = conversationController.listConversations;
