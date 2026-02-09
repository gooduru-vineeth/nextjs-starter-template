import { pgTable, timestamp, uuid, integer } from 'drizzle-orm/pg-core';

export const playbackSessions = pgTable('playback_sessions', {
  id: uuid('id').defaultRandom().primaryKey(),
  conversationId: uuid('conversation_id').notNull(),
  userId: uuid('user_id').notNull(),
  startedAt: timestamp('started_at').defaultNow().notNull(),
  endedAt: timestamp('ended_at'),
  durationSeconds: integer('duration_seconds').default(0),
  startOffset: integer('start_offset'),
  endOffset: integer('end_offset')
});

export type PlaybackSession = typeof playbackSessions.$inferSelect;
export type NewPlaybackSession = typeof playbackSessions.$inferInsert;
