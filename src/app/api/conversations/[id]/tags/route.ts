import { tagController } from '@/features/tags/controllers/tag.controller';

export const GET = tagController.getConversationTags;
export const POST = tagController.addOrAutoTag;
export const DELETE = tagController.removeTag;
