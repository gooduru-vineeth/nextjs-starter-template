import { db } from '@/lib/db'
import { users, User, NewUser } from '@/lib/db/schema'
import { eq } from 'drizzle-orm'

export const authRepository = {
  async findByEmail(email: string): Promise<User | null> {
    const result = await db
      .select()
      .from(users)
      .where(eq(users.email, email))
    return result[0] ?? null
  },

  async findById(id: string): Promise<User | null> {
    const result = await db.select().from(users).where(eq(users.id, id))
    return result[0] ?? null
  },

  async findByIdSafe(
    id: string
  ): Promise<Omit<User, 'password'> | null> {
    const result = await db
      .select({
        id: users.id,
        email: users.email,
        name: users.name,
        isActive: users.isActive,
        createdAt: users.createdAt,
        updatedAt: users.updatedAt
      })
      .from(users)
      .where(eq(users.id, id))
    return result[0] ?? null
  },

  async create(data: NewUser): Promise<User> {
    const result = await db.insert(users).values(data).returning()
    return result[0]
  }
}
