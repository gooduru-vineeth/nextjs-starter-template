import { relations } from 'drizzle-orm';
import { users } from './users';
import { projects } from './projects';
import { conversations } from './conversations';
import { playbackPositions } from './playback-positions';
import { summaries } from './summaries';
import { highlights } from './highlights';
import { bookmarks } from './bookmarks';
import { aiInteractions } from './ai-interactions';
import { userPreferences } from './user-preferences';
import { sharedLinks } from './shared-links';
import { projectMembers } from './project-members';
import { queueItems } from './queue-items';
import { conversationTags } from './conversation-tags';
import { tags } from './tags';
import { flashcards } from './flashcards';

export const usersRelations = relations(users, ({ many, one }) => ({
  projects: many(projects),
  conversations: many(conversations),
  playbackPositions: many(playbackPositions),
  highlights: many(highlights),
  bookmarks: many(bookmarks),
  aiInteractions: many(aiInteractions),
  preferences: one(userPreferences),
  sharedLinks: many(sharedLinks),
  projectMemberships: many(projectMembers),
  queueItems: many(queueItems),
  flashcards: many(flashcards)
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
    playbackPosition: one(playbackPositions),
    summaries: many(summaries),
    highlights: many(highlights),
    bookmarks: many(bookmarks),
    aiInteractions: many(aiInteractions),
    sharedLinks: many(sharedLinks),
    queueItems: many(queueItems),
    conversationTags: many(conversationTags),
    flashcards: many(flashcards)
  })
);

export const playbackPositionsRelations = relations(
  playbackPositions,
  ({ one }) => ({
    conversation: one(conversations, {
      fields: [playbackPositions.conversationId],
      references: [conversations.id]
    }),
    user: one(users, {
      fields: [playbackPositions.userId],
      references: [users.id]
    })
  })
);

export const summariesRelations = relations(summaries, ({ one }) => ({
  conversation: one(conversations, {
    fields: [summaries.conversationId],
    references: [conversations.id]
  })
}));

export const highlightsRelations = relations(highlights, ({ one }) => ({
  conversation: one(conversations, {
    fields: [highlights.conversationId],
    references: [conversations.id]
  }),
  user: one(users, {
    fields: [highlights.userId],
    references: [users.id]
  })
}));

export const bookmarksRelations = relations(bookmarks, ({ one }) => ({
  conversation: one(conversations, {
    fields: [bookmarks.conversationId],
    references: [conversations.id]
  }),
  user: one(users, {
    fields: [bookmarks.userId],
    references: [users.id]
  })
}));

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

export const userPreferencesRelations = relations(
  userPreferences,
  ({ one }) => ({
    user: one(users, {
      fields: [userPreferences.userId],
      references: [users.id]
    })
  })
);

export const sharedLinksRelations = relations(sharedLinks, ({ one }) => ({
  conversation: one(conversations, {
    fields: [sharedLinks.conversationId],
    references: [conversations.id]
  }),
  createdBy: one(users, {
    fields: [sharedLinks.createdByUserId],
    references: [users.id]
  })
}));

export const projectMembersRelations = relations(projectMembers, ({ one }) => ({
  project: one(projects, {
    fields: [projectMembers.projectId],
    references: [projects.id]
  }),
  user: one(users, {
    fields: [projectMembers.userId],
    references: [users.id]
  }),
  invitedBy: one(users, {
    fields: [projectMembers.invitedByUserId],
    references: [users.id]
  })
}));

export const queueItemsRelations = relations(queueItems, ({ one }) => ({
  user: one(users, {
    fields: [queueItems.userId],
    references: [users.id]
  }),
  conversation: one(conversations, {
    fields: [queueItems.conversationId],
    references: [conversations.id]
  })
}));

export const tagsRelations = relations(tags, ({ many }) => ({
  conversationTags: many(conversationTags)
}));

export const conversationTagsRelations = relations(
  conversationTags,
  ({ one }) => ({
    conversation: one(conversations, {
      fields: [conversationTags.conversationId],
      references: [conversations.id]
    }),
    tag: one(tags, {
      fields: [conversationTags.tagId],
      references: [tags.id]
    })
  })
);

export const flashcardsRelations = relations(flashcards, ({ one }) => ({
  conversation: one(conversations, {
    fields: [flashcards.conversationId],
    references: [conversations.id]
  }),
  user: one(users, {
    fields: [flashcards.userId],
    references: [users.id]
  })
}));
