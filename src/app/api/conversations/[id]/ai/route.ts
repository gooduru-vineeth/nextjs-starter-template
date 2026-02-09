import { aiInteractionController } from '@/features/conversations/controllers/ai-interaction.controller';

export const POST = aiInteractionController.createInteraction;
export const GET = aiInteractionController.listInteractions;
