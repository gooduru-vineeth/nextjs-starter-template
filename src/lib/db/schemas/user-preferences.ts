import {
  integer,
  pgTable,
  real,
  text,
  timestamp,
  uuid
} from 'drizzle-orm/pg-core';
import { users } from './users';

export const userPreferences = pgTable('user_preferences', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: uuid('user_id')
    .notNull()
    .unique()
    .references(() => users.id, { onDelete: 'cascade' }),
  defaultVoiceId: text('default_voice_id'),
  defaultSpeed: real('default_speed').default(1.0).notNull(),
  theme: text('theme').default('system').notNull(),
  fontSize: integer('font_size').default(16).notNull(),
  fontFamily: text('font_family').default('system').notNull(),
  lineSpacing: real('line_spacing').default(1.5).notNull(),
  dailyGoalMinutes: integer('daily_goal_minutes'),
  updatedAt: timestamp('updated_at').defaultNow().notNull()
});

export type UserPreference = typeof userPreferences.$inferSelect;
export type NewUserPreference = typeof userPreferences.$inferInsert;
