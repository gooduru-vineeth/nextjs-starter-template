import { flashcardController } from '@/features/flashcards/controllers/flashcard.controller';

export const GET = flashcardController.listFlashcards;
export const POST = flashcardController.generateFlashcards;
