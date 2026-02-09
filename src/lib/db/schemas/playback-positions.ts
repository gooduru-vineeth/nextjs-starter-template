import {
  integer,
  pgTable,
  real,
  text,
  timestamp,
  uuid
} from 'drizzle-orm/pg-core';
import { users } from './users';
import { conversations } from './conversations';

export const playbackPositions = pgTable('playback_positions', {
  id: uuid('id').defaultRandom().primaryKey(),
  conversationId: uuid('conversation_id')
    .notNull()
    .references(() => conversations.id, { onDelete: 'cascade' }),
  userId: uuid('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  contentType: text('content_type').default('original').notNull(),
  position: integer('position').default(0).notNull(),
  sentenceIndex: integer('sentence_index'),
  paragraphIndex: integer('paragraph_index'),
  percentage: real('percentage').default(0).notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull()
});

export type PlaybackPosition = typeof playbackPositions.$inferSelect;
export type NewPlaybackPosition = typeof playbackPositions.$inferInsert;
