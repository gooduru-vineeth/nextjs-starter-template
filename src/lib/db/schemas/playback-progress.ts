import {
  boolean,
  integer,
  pgTable,
  real,
  text,
  timestamp,
  unique,
  uuid
} from 'drizzle-orm/pg-core'

import { contentBlocks } from './content-blocks'
import { conversations } from './conversations'
import { users } from './users'

export const playbackProgress = pgTable(
  'playback_progress',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    conversationId: uuid('conversation_id')
      .notNull()
      .references(() => conversations.id, { onDelete: 'cascade' }),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    blockId: uuid('block_id').references(() => contentBlocks.id, {
      onDelete: 'set null'
    }),
    charOffset: integer('char_offset').default(0),
    percentage: real('percentage').default(0),
    playbackSpeed: real('playback_speed').default(1),
    lastListenedAt: timestamp('last_listened_at').defaultNow(),
    isComplete: boolean('is_complete').default(false),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull()
  },
  (table) => [unique('user_conversation_unique').on(table.userId, table.conversationId)]
)

export type PlaybackProgress = typeof playbackProgress.$inferSelect
export type NewPlaybackProgress = typeof playbackProgress.$inferInsert
