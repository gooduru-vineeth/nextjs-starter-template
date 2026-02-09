import { projectController } from '@/features/projects/controllers/project.controller';

export const GET = projectController.list;
export const POST = projectController.create;
