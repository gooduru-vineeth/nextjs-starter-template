import { integer, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core'

import { conversations } from './conversations'

export const contentBlocks = pgTable('content_blocks', {
  id: uuid('id').defaultRandom().primaryKey(),
  conversationId: uuid('conversation_id')
    .notNull()
    .references(() => conversations.id, { onDelete: 'cascade' }),
  blockType: text('block_type')
    .notNull()
    .$type<'heading' | 'paragraph' | 'list' | 'quote' | 'code'>(),
  headingLevel: integer('heading_level'),
  content: text('content').notNull(),
  plainText: text('plain_text').notNull(),
  wordCount: integer('word_count').default(0),
  charOffset: integer('char_offset').default(0),
  sortOrder: integer('sort_order').default(0),
  createdAt: timestamp('created_at').defaultNow().notNull()
})

export type ContentBlock = typeof contentBlocks.$inferSelect
export type NewContentBlock = typeof contentBlocks.$inferInsert
