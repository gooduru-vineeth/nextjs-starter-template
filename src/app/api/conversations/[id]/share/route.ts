import { collaborationController } from '@/features/collaboration/controllers/collaboration.controller';

export const POST = collaborationController.createShareLink;
export const GET = collaborationController.listShareLinks;
