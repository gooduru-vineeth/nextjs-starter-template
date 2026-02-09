import { integer, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core'

import { projects } from './projects'
import { users } from './users'

export const conversations = pgTable('conversations', {
  id: uuid('id').defaultRandom().primaryKey(),
  projectId: uuid('project_id')
    .notNull()
    .references(() => projects.id, { onDelete: 'cascade' }),
  userId: uuid('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  title: text('title').notNull(),
  sourceType: text('source_type').notNull().$type<'text' | 'upload' | 'url'>(),
  sourceUrl: text('source_url'),
  sourceFileName: text('source_file_name'),
  sourceMimeType: text('source_mime_type'),
  language: text('language').default('en'),
  wordCount: integer('word_count').default(0),
  estimatedReadTime: integer('estimated_read_time').default(0),
  status: text('status')
    .notNull()
    .$type<'processing' | 'ready' | 'error'>()
    .default('processing'),
  errorMessage: text('error_message'),
  sortOrder: integer('sort_order').default(0),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull()
})

export type Conversation = typeof conversations.$inferSelect
export type NewConversation = typeof conversations.$inferInsert
