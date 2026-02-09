import { conversationController } from '@/features/conversations/controllers/conversation.controller';

export const GET = conversationController.listByProject;
export const POST = conversationController.createInProject;
