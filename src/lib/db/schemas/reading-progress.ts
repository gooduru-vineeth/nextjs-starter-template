import {
  pgTable,
  text,
  timestamp,
  uuid,
  integer,
  real,
  uniqueIndex
} from 'drizzle-orm/pg-core';

export const readingProgress = pgTable(
  'reading_progress',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    conversationId: uuid('conversation_id').notNull(),
    userId: uuid('user_id').notNull(),
    characterOffset: integer('character_offset').default(0),
    paragraphIndex: integer('paragraph_index').default(0),
    percentComplete: real('percent_complete').default(0),
    playbackSpeed: real('playback_speed').default(1.0),
    voiceId: text('voice_id'),
    updatedAt: timestamp('updated_at').defaultNow().notNull()
  },
  (table) => [
    uniqueIndex('reading_progress_conv_user_idx').on(
      table.conversationId,
      table.userId
    )
  ]
);

export type ReadingProgress = typeof readingProgress.$inferSelect;
export type NewReadingProgress = typeof readingProgress.$inferInsert;
