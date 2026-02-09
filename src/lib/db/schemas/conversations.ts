import {
  integer,
  pgTable,
  real,
  text,
  timestamp,
  uuid,
  boolean
} from 'drizzle-orm/pg-core';
import { users } from './users';
import { projects } from './projects';

export const conversations = pgTable('conversations', {
  id: uuid('id').defaultRandom().primaryKey(),
  projectId: uuid('project_id')
    .notNull()
    .references(() => projects.id, { onDelete: 'cascade' }),
  userId: uuid('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  title: text('title').notNull(),
  sourceType: text('source_type').notNull(),
  sourceUrl: text('source_url'),
  sourceFilename: text('source_filename'),
  originalContent: text('original_content').notNull(),
  extractedContent: text('extracted_content').notNull(),
  contentLanguage: text('content_language'),
  status: text('status').default('unread').notNull(),
  readingProgress: integer('reading_progress').default(0).notNull(),
  voiceId: text('voice_id'),
  playbackSpeed: real('playback_speed'),
  lastListenedAt: timestamp('last_listened_at'),
  isArchived: boolean('is_archived').default(false).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull()
});

export type Conversation = typeof conversations.$inferSelect;
export type NewConversation = typeof conversations.$inferInsert;
