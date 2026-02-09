import { annotationController } from '@/features/annotations/controllers/annotation.controller';

export const GET = annotationController.list;
export const POST = annotationController.create;
