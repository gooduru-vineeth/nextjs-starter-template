import { progressController } from '@/features/progress/controllers/progress.controller'

export const GET = progressController.get
export const PUT = progressController.upsert
export const DELETE = progressController.reset
