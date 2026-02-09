import { db } from '@/lib/db';
import {
  projectMembers,
  type ProjectMember,
  type NewProjectMember
} from '@/lib/db/schema';
import { eq, and } from 'drizzle-orm';

export const projectMemberRepository = {
  async findByProject(projectId: string): Promise<ProjectMember[]> {
    return db
      .select()
      .from(projectMembers)
      .where(eq(projectMembers.projectId, projectId));
  },

  async findByProjectAndUser(
    projectId: string,
    userId: string
  ): Promise<ProjectMember | null> {
    const result = await db
      .select()
      .from(projectMembers)
      .where(
        and(
          eq(projectMembers.projectId, projectId),
          eq(projectMembers.userId, userId)
        )
      );
    return result[0] ?? null;
  },

  async create(data: NewProjectMember): Promise<ProjectMember> {
    const result = await db.insert(projectMembers).values(data).returning();
    return result[0];
  },

  async updateRole(id: string, role: string): Promise<ProjectMember | null> {
    const result = await db
      .update(projectMembers)
      .set({ role })
      .where(eq(projectMembers.id, id))
      .returning();
    return result[0] ?? null;
  },

  async updateAcceptedAt(
    id: string,
    acceptedAt: Date
  ): Promise<ProjectMember | null> {
    const result = await db
      .update(projectMembers)
      .set({ acceptedAt })
      .where(eq(projectMembers.id, id))
      .returning();
    return result[0] ?? null;
  },

  async delete(id: string): Promise<boolean> {
    const result = await db
      .delete(projectMembers)
      .where(eq(projectMembers.id, id))
      .returning();
    return result.length > 0;
  },

  async findById(id: string): Promise<ProjectMember | null> {
    const result = await db
      .select()
      .from(projectMembers)
      .where(eq(projectMembers.id, id));
    return result[0] ?? null;
  }
};
