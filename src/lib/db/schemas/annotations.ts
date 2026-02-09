import { pgTable, text, timestamp, uuid, integer } from 'drizzle-orm/pg-core';

export const annotations = pgTable('annotations', {
  id: uuid('id').defaultRandom().primaryKey(),
  conversationId: uuid('conversation_id').notNull(),
  userId: uuid('user_id').notNull(),
  startOffset: integer('start_offset').notNull(),
  endOffset: integer('end_offset').notNull(),
  selectedText: text('selected_text').notNull(),
  note: text('note'),
  aiExplanation: text('ai_explanation'),
  color: text('color').default('#fbbf24'),
  createdAt: timestamp('created_at').defaultNow().notNull()
});

export type Annotation = typeof annotations.$inferSelect;
export type NewAnnotation = typeof annotations.$inferInsert;
