import { integer, pgTable, real, text, timestamp, uuid } from 'drizzle-orm/pg-core'

import { users } from './users'

export const userPreferences = pgTable('user_preferences', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: uuid('user_id')
    .notNull()
    .unique()
    .references(() => users.id, { onDelete: 'cascade' }),
  defaultSpeed: real('default_speed').default(1),
  defaultVoice: text('default_voice'),
  fontSize: integer('font_size').default(16),
  readingTheme: text('reading_theme').default('default'),
  autoSaveInterval: integer('auto_save_interval').default(5),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull()
})

export type UserPreference = typeof userPreferences.$inferSelect
export type NewUserPreference = typeof userPreferences.$inferInsert
