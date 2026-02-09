import { projectController } from '@/features/projects/controllers/project.controller';

export const GET = projectController.getById;
export const PATCH = projectController.update;
export const DELETE = projectController.remove;
