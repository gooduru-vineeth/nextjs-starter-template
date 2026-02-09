import { collaborationController } from '@/features/collaboration/controllers/collaboration.controller';

export const PATCH = collaborationController.updateMemberRole;
export const DELETE = collaborationController.removeMember;
