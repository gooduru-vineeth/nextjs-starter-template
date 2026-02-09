import { relations } from 'drizzle-orm';
import { users } from './users';
import { projects } from './projects';
import { conversations } from './conversations';
import { readingProgress } from './reading-progress';
import { aiInteractions } from './ai-interactions';
import { annotations } from './annotations';
import { userPreferences } from './user-preferences';
import { projectMembers } from './project-members';
import { sharedLinks } from './shared-links';
import { playbackSessions } from './playback-sessions';

export const usersRelations = relations(users, ({ many, one }) => ({
  projects: many(projects),
  readingProgress: many(readingProgress),
  preferences: one(userPreferences, {
    fields: [users.id],
    references: [userPreferences.userId]
  }),
  projectMemberships: many(projectMembers),
  createdSharedLinks: many(sharedLinks),
  playbackSessions: many(playbackSessions)
}));

export const projectsRelations = relations(projects, ({ one, many }) => ({
  user: one(users, {
    fields: [projects.userId],
    references: [users.id]
  }),
  conversations: many(conversations),
  members: many(projectMembers)
}));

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
    readingProgress: many(readingProgress),
    aiInteractions: many(aiInteractions),
    annotations: many(annotations),
    sharedLinks: many(sharedLinks),
    playbackSessions: many(playbackSessions)
  })
);

export const readingProgressRelations = relations(
  readingProgress,
  ({ one }) => ({
    conversation: one(conversations, {
      fields: [readingProgress.conversationId],
      references: [conversations.id]
    }),
    user: one(users, {
      fields: [readingProgress.userId],
      references: [users.id]
    })
  })
);

export const aiInteractionsRelations = relations(aiInteractions, ({ one }) => ({
  conversation: one(conversations, {
    fields: [aiInteractions.conversationId],
    references: [conversations.id]
  }),
  user: one(users, {
    fields: [aiInteractions.userId],
    references: [users.id]
  })
}));

export const annotationsRelations = relations(annotations, ({ one }) => ({
  conversation: one(conversations, {
    fields: [annotations.conversationId],
    references: [conversations.id]
  }),
  user: one(users, {
    fields: [annotations.userId],
    references: [users.id]
  })
}));

export const userPreferencesRelations = relations(
  userPreferences,
  ({ one }) => ({
    user: one(users, {
      fields: [userPreferences.userId],
      references: [users.id]
    })
  })
);

export const projectMembersRelations = relations(projectMembers, ({ one }) => ({
  project: one(projects, {
    fields: [projectMembers.projectId],
    references: [projects.id]
  }),
  user: one(users, {
    fields: [projectMembers.userId],
    references: [users.id]
  })
}));

export const sharedLinksRelations = relations(sharedLinks, ({ one }) => ({
  conversation: one(conversations, {
    fields: [sharedLinks.conversationId],
    references: [conversations.id]
  }),
  createdByUser: one(users, {
    fields: [sharedLinks.createdByUserId],
    references: [users.id]
  })
}));

export const playbackSessionsRelations = relations(
  playbackSessions,
  ({ one }) => ({
    conversation: one(conversations, {
      fields: [playbackSessions.conversationId],
      references: [conversations.id]
    }),
    user: one(users, {
      fields: [playbackSessions.userId],
      references: [users.id]
    })
  })
);
