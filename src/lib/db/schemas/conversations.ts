import {
  pgTable,
  text,
  timestamp,
  uuid,
  boolean,
  jsonb
} from 'drizzle-orm/pg-core';

export const conversations = pgTable('conversations', {
  id: uuid('id').defaultRandom().primaryKey(),
  projectId: uuid('project_id').notNull(),
  userId: uuid('user_id').notNull(),
  title: text('title').notNull(),
  sourceType: text('source_type').notNull(), // 'text' | 'url' | 'upload'
  sourceUrl: text('source_url'),
  originalContent: text('original_content'),
  extractedContent: text('extracted_content').notNull(),
  structuredContent: jsonb('structured_content'),
  language: text('language').default('en'),
  isStarred: boolean('is_starred').default(false),
  isArchived: boolean('is_archived').default(false),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull()
});

export type Conversation = typeof conversations.$inferSelect;
export type NewConversation = typeof conversations.$inferInsert;
