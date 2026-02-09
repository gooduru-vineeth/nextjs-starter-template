import { conversationController } from '@/features/conversations/controllers/conversation.controller'

export const GET = conversationController.get
export const PATCH = conversationController.update
export const DELETE = conversationController.delete
