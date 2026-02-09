import { relations } from 'drizzle-orm'

import { contentBlocks } from './content-blocks'
import { conversations } from './conversations'
import { playbackProgress } from './playback-progress'
import { projects } from './projects'
import { userPreferences } from './user-preferences'
import { users } from './users'

export const usersRelations = relations(users, ({ many, one }) => ({
  projects: many(projects),
  conversations: many(conversations),
  playbackProgress: many(playbackProgress),
  preferences: one(userPreferences)
}))

export const projectsRelations = relations(projects, ({ one, many }) => ({
  user: one(users, {
    fields: [projects.userId],
    references: [users.id]
  }),
  conversations: many(conversations)
}))

export const conversationsRelations = relations(
  conversations,
  ({ one, many }) => ({
    project: one(projects, {
      fields: [conversations.projectId],
      references: [projects.id]
    }),
    user: one(users, {
      fields: [conversations.userId],
      references: [users.id]
    }),
    contentBlocks: many(contentBlocks),
    playbackProgress: many(playbackProgress)
  })
)

export const contentBlocksRelations = relations(contentBlocks, ({ one }) => ({
  conversation: one(conversations, {
    fields: [contentBlocks.conversationId],
    references: [conversations.id]
  })
}))

export const playbackProgressRelations = relations(
  playbackProgress,
  ({ one }) => ({
    conversation: one(conversations, {
      fields: [playbackProgress.conversationId],
      references: [conversations.id]
    }),
    user: one(users, {
      fields: [playbackProgress.userId],
      references: [users.id]
    }),
    block: one(contentBlocks, {
      fields: [playbackProgress.blockId],
      references: [contentBlocks.id]
    })
  })
)

export const userPreferencesRelations = relations(
  userPreferences,
  ({ one }) => ({
    user: one(users, {
      fields: [userPreferences.userId],
      references: [users.id]
    })
  })
)
