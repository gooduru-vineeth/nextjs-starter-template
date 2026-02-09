import { pgTable, text, timestamp, uuid, jsonb } from 'drizzle-orm/pg-core';

export const aiInteractions = pgTable('ai_interactions', {
  id: uuid('id').defaultRandom().primaryKey(),
  conversationId: uuid('conversation_id').notNull(),
  userId: uuid('user_id').notNull(),
  type: text('type').notNull(), // 'summary' | 'qa' | 'takeaways' | 'annotation' | 'translation'
  input: text('input'),
  output: text('output').notNull(),
  metadata: jsonb('metadata'),
  createdAt: timestamp('created_at').defaultNow().notNull()
});

export type AiInteraction = typeof aiInteractions.$inferSelect;
export type NewAiInteraction = typeof aiInteractions.$inferInsert;
