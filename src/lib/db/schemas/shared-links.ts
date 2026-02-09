import {
  pgTable,
  text,
  timestamp,
  uuid,
  boolean,
  integer
} from 'drizzle-orm/pg-core';

export const sharedLinks = pgTable('shared_links', {
  id: uuid('id').defaultRandom().primaryKey(),
  conversationId: uuid('conversation_id').notNull(),
  createdByUserId: uuid('created_by_user_id').notNull(),
  token: text('token').notNull().unique(),
  isPasswordProtected: boolean('is_password_protected').default(false),
  passwordHash: text('password_hash'),
  expiresAt: timestamp('expires_at'),
  maxViews: integer('max_views'),
  viewCount: integer('view_count').default(0),
  isActive: boolean('is_active').default(true),
  createdAt: timestamp('created_at').defaultNow().notNull()
});

export type SharedLink = typeof sharedLinks.$inferSelect;
export type NewSharedLink = typeof sharedLinks.$inferInsert;
