import { db } from '@/lib/db'
import {
  projects,
  Project,
  NewProject,
  conversations
} from '@/lib/db/schema'
import { and, eq, asc } from 'drizzle-orm'

export const projectRepository = {
  async findAllByUserId(userId: string): Promise<Project[]> {
    return db
      .select()
      .from(projects)
      .where(
        and(eq(projects.userId, userId), eq(projects.isArchived, false))
      )
      .orderBy(asc(projects.sortOrder), asc(projects.createdAt))
  },

  async findById(id: string): Promise<Project | null> {
    const result = await db
      .select()
      .from(projects)
      .where(eq(projects.id, id))
    return result[0] ?? null
  },

  async findByIdWithConversations(id: string): Promise<{
    project: Project
    conversations: Array<{
      id: string
      title: string
      sourceType: string
      wordCount: number | null
      status: string
      createdAt: Date
    }>
  } | null> {
    const project = await this.findById(id)
    if (!project) return null

    const convos = await db
      .select({
        id: conversations.id,
        title: conversations.title,
        sourceType: conversations.sourceType,
        wordCount: conversations.wordCount,
        status: conversations.status,
        createdAt: conversations.createdAt
      })
      .from(conversations)
      .where(eq(conversations.projectId, id))
      .orderBy(asc(conversations.sortOrder), asc(conversations.createdAt))

    return { project, conversations: convos }
  },

  async create(data: NewProject): Promise<Project> {
    const result = await db.insert(projects).values(data).returning()
    return result[0]
  },

  async update(
    id: string,
    data: Partial<Omit<NewProject, 'id' | 'userId'>>
  ): Promise<Project | null> {
    const result = await db
      .update(projects)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(projects.id, id))
      .returning()
    return result[0] ?? null
  },

  async delete(id: string): Promise<boolean> {
    const result = await db
      .delete(projects)
      .where(eq(projects.id, id))
      .returning()
    return result.length > 0
  }
}
