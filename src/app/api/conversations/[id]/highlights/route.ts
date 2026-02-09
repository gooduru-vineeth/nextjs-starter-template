import { annotationController } from '@/features/conversations/controllers/annotation.controller';

export const POST = annotationController.createHighlight;
export const GET = annotationController.listHighlights;
