import { projectController } from '@/features/projects/controllers/project.controller';

export const GET = projectController.getById;
export const PUT = projectController.update;
export const DELETE = projectController.delete;
