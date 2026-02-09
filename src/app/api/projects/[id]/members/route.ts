import { collaborationController } from '@/features/collaboration/controllers/collaboration.controller';

export const GET = collaborationController.listMembers;
export const POST = collaborationController.inviteMember;
