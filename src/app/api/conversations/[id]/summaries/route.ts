import { summaryController } from '@/features/conversations/controllers/summary.controller';

export const POST = summaryController.generateSummary;
export const GET = summaryController.listSummaries;
