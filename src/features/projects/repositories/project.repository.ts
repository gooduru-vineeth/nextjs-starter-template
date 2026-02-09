import { db } from '@/lib/db';
import { projects, type Project, type NewProject } from '@/lib/db/schema';
import { eq, desc, count } from 'drizzle-orm';

export const projectRepository = {
  async findAllByUserId(userId: string): Promise<Project[]> {
    return db
      .select()
      .from(projects)
      .where(eq(projects.userId, userId))
      .orderBy(desc(projects.isPinned), desc(projects.updatedAt));
  },

  async findById(id: string): Promise<Project | null> {
    const result = await db.select().from(projects).where(eq(projects.id, id));
    return result[0] ?? null;
  },

  async create(data: NewProject): Promise<Project> {
    const result = await db.insert(projects).values(data).returning();
    return result[0];
  },

  async update(id: string, data: Partial<NewProject>): Promise<Project | null> {
    const result = await db
      .update(projects)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(projects.id, id))
      .returning();
    return result[0] ?? null;
  },

  async delete(id: string): Promise<boolean> {
    const result = await db
      .delete(projects)
      .where(eq(projects.id, id))
      .returning();
    return result.length > 0;
  },

  async countByUserId(userId: string): Promise<number> {
    const result = await db
      .select({ value: count() })
      .from(projects)
      .where(eq(projects.userId, userId));
    return result[0]?.value ?? 0;
  }
};
