import { sharingController } from '@/features/sharing/controllers/sharing.controller';

export const POST = sharingController.inviteMember;
export const GET = sharingController.listMembers;
export const DELETE = sharingController.removeMember;
