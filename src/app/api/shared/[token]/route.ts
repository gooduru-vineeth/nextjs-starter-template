import { collaborationController } from '@/features/collaboration/controllers/collaboration.controller';

export const GET = collaborationController.accessSharedContent;
export const POST = collaborationController.submitPassword;
