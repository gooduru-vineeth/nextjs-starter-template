import { sharingController } from '@/features/sharing/controllers/sharing.controller';

export const POST = sharingController.createShareLink;
export const GET = sharingController.listShareLinks;
export const DELETE = sharingController.revokeShareLink;
