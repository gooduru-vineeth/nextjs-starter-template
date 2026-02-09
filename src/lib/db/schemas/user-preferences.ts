import {
  pgTable,
  text,
  timestamp,
  uuid,
  integer,
  real,
  uniqueIndex
} from 'drizzle-orm/pg-core';

export const userPreferences = pgTable(
  'user_preferences',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id').notNull(),
    defaultVoiceId: text('default_voice_id'),
    defaultSpeed: real('default_speed').default(1.0),
    defaultLanguage: text('default_language').default('en'),
    theme: text('theme').default('system'), // 'light' | 'dark' | 'sepia' | 'system'
    fontSize: integer('font_size').default(16),
    lineSpacing: real('line_spacing').default(1.6),
    progressSyncInterval: integer('progress_sync_interval').default(120),
    updatedAt: timestamp('updated_at').defaultNow().notNull()
  },
  (table) => [uniqueIndex('user_preferences_user_idx').on(table.userId)]
);

export type UserPreference = typeof userPreferences.$inferSelect;
export type NewUserPreference = typeof userPreferences.$inferInsert;
