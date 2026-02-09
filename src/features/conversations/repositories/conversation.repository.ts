import { db } from '@/lib/db';
import {
  conversations,
  type Conversation,
  type NewConversation,
  projects
} from '@/lib/db/schema';
import { eq, and, desc, ilike, or, type SQL } from 'drizzle-orm';

export interface ConversationFilters {
  status?: string;
  isArchived?: boolean;
}

export interface ConversationWithProject extends Conversation {
  projectName: string | null;
  projectColor: string | null;
}

export const conversationRepository = {
  async findById(id: string): Promise<Conversation | null> {
    const result = await db
      .select()
      .from(conversations)
      .where(eq(conversations.id, id));
    return result[0] ?? null;
  },

  async findByIdAndUserId(
    id: string,
    userId: string
  ): Promise<Conversation | null> {
    const result = await db
      .select()
      .from(conversations)
      .where(and(eq(conversations.id, id), eq(conversations.userId, userId)));
    return result[0] ?? null;
  },

  async findByProjectId(
    projectId: string,
    filters?: ConversationFilters
  ): Promise<Conversation[]> {
    const conditions: SQL[] = [eq(conversations.projectId, projectId)];

    if (filters?.status) {
      conditions.push(eq(conversations.status, filters.status));
    }
    if (filters?.isArchived !== undefined) {
      conditions.push(eq(conversations.isArchived, filters.isArchived));
    } else {
      conditions.push(eq(conversations.isArchived, false));
    }

    return db
      .select()
      .from(conversations)
      .where(and(...conditions))
      .orderBy(desc(conversations.updatedAt));
  },

  async findByUserId(
    userId: string,
    filters?: ConversationFilters
  ): Promise<Conversation[]> {
    const conditions: SQL[] = [eq(conversations.userId, userId)];

    if (filters?.status) {
      conditions.push(eq(conversations.status, filters.status));
    }
    if (filters?.isArchived !== undefined) {
      conditions.push(eq(conversations.isArchived, filters.isArchived));
    } else {
      conditions.push(eq(conversations.isArchived, false));
    }

    return db
      .select()
      .from(conversations)
      .where(and(...conditions))
      .orderBy(desc(conversations.updatedAt));
  },

  async create(data: NewConversation): Promise<Conversation> {
    const result = await db.insert(conversations).values(data).returning();
    return result[0];
  },

  async update(
    id: string,
    data: Partial<NewConversation>
  ): Promise<Conversation | null> {
    const result = await db
      .update(conversations)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(conversations.id, id))
      .returning();
    return result[0] ?? null;
  },

  async delete(id: string): Promise<boolean> {
    const result = await db
      .delete(conversations)
      .where(eq(conversations.id, id))
      .returning();
    return result.length > 0;
  },

  async searchByContent(
    userId: string,
    query: string
  ): Promise<ConversationWithProject[]> {
    const searchTerm = `%${query}%`;
    const result = await db
      .select({
        id: conversations.id,
        projectId: conversations.projectId,
        userId: conversations.userId,
        title: conversations.title,
        sourceType: conversations.sourceType,
        sourceUrl: conversations.sourceUrl,
        sourceFilename: conversations.sourceFilename,
        originalContent: conversations.originalContent,
        extractedContent: conversations.extractedContent,
        contentLanguage: conversations.contentLanguage,
        status: conversations.status,
        readingProgress: conversations.readingProgress,
        voiceId: conversations.voiceId,
        playbackSpeed: conversations.playbackSpeed,
        lastListenedAt: conversations.lastListenedAt,
        isArchived: conversations.isArchived,
        createdAt: conversations.createdAt,
        updatedAt: conversations.updatedAt,
        projectName: projects.name,
        projectColor: projects.color
      })
      .from(conversations)
      .leftJoin(projects, eq(conversations.projectId, projects.id))
      .where(
        and(
          eq(conversations.userId, userId),
          eq(conversations.isArchived, false),
          or(
            ilike(conversations.title, searchTerm),
            ilike(conversations.extractedContent, searchTerm)
          )
        )
      )
      .orderBy(desc(conversations.updatedAt))
      .limit(50);

    return result;
  }
};
