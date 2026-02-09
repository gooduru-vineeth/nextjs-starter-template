import { db } from '@/lib/db';
import {
  playbackSessions,
  type PlaybackSession,
  type NewPlaybackSession
} from '@/lib/db/schema';
import { eq, and, gte, lte, sum, sql } from 'drizzle-orm';

interface DateRange {
  from: Date;
  to: Date;
}

export const playbackSessionRepository = {
  async create(data: NewPlaybackSession): Promise<PlaybackSession> {
    const result = await db.insert(playbackSessions).values(data).returning();
    return result[0];
  },

  async endSession(
    id: string,
    endOffset: number
  ): Promise<PlaybackSession | null> {
    const endedAt = new Date();

    const sessions = await db
      .select()
      .from(playbackSessions)
      .where(eq(playbackSessions.id, id));

    const session = sessions[0];
    if (!session) return null;

    const durationSeconds = Math.round(
      (endedAt.getTime() - session.startedAt.getTime()) / 1000
    );

    const result = await db
      .update(playbackSessions)
      .set({
        endedAt,
        endOffset,
        durationSeconds: Math.max(0, durationSeconds)
      })
      .where(eq(playbackSessions.id, id))
      .returning();

    return result[0] ?? null;
  },

  async findByUser(
    userId: string,
    dateRange?: DateRange
  ): Promise<PlaybackSession[]> {
    const conditions = [eq(playbackSessions.userId, userId)];

    if (dateRange) {
      conditions.push(gte(playbackSessions.startedAt, dateRange.from));
      conditions.push(lte(playbackSessions.startedAt, dateRange.to));
    }

    return db
      .select()
      .from(playbackSessions)
      .where(and(...conditions))
      .orderBy(playbackSessions.startedAt);
  },

  async getTotalDuration(
    userId: string,
    dateRange?: DateRange
  ): Promise<number> {
    const conditions = [eq(playbackSessions.userId, userId)];

    if (dateRange) {
      conditions.push(gte(playbackSessions.startedAt, dateRange.from));
      conditions.push(lte(playbackSessions.startedAt, dateRange.to));
    }

    const result = await db
      .select({
        total: sum(playbackSessions.durationSeconds)
      })
      .from(playbackSessions)
      .where(and(...conditions));

    return Number(result[0]?.total ?? 0);
  },

  async getDailyDurations(
    userId: string,
    dateRange: DateRange
  ): Promise<{ date: string; totalSeconds: number }[]> {
    const result = await db
      .select({
        date: sql<string>`DATE(${playbackSessions.startedAt})`.as('date'),
        totalSeconds:
          sql<number>`COALESCE(SUM(${playbackSessions.durationSeconds}), 0)`.as(
            'total_seconds'
          )
      })
      .from(playbackSessions)
      .where(
        and(
          eq(playbackSessions.userId, userId),
          gte(playbackSessions.startedAt, dateRange.from),
          lte(playbackSessions.startedAt, dateRange.to)
        )
      )
      .groupBy(sql`DATE(${playbackSessions.startedAt})`)
      .orderBy(sql`DATE(${playbackSessions.startedAt})`);

    return result.map((row) => ({
      date: String(row.date),
      totalSeconds: Number(row.totalSeconds)
    }));
  },

  async getDistinctActiveDates(userId: string): Promise<string[]> {
    const result = await db
      .select({
        date: sql<string>`DISTINCT DATE(${playbackSessions.startedAt})`.as(
          'date'
        )
      })
      .from(playbackSessions)
      .where(eq(playbackSessions.userId, userId))
      .orderBy(sql`DATE(${playbackSessions.startedAt})`);

    return result.map((row) => String(row.date));
  },

  async getConversationStats(
    conversationId: string,
    userId: string
  ): Promise<{ totalTimeSeconds: number; sessionsCount: number }> {
    const result = await db
      .select({
        totalTimeSeconds:
          sql<number>`COALESCE(SUM(${playbackSessions.durationSeconds}), 0)`.as(
            'total_time'
          ),
        sessionsCount: sql<number>`COUNT(*)`.as('sessions_count')
      })
      .from(playbackSessions)
      .where(
        and(
          eq(playbackSessions.conversationId, conversationId),
          eq(playbackSessions.userId, userId)
        )
      );

    return {
      totalTimeSeconds: Number(result[0]?.totalTimeSeconds ?? 0),
      sessionsCount: Number(result[0]?.sessionsCount ?? 0)
    };
  }
};
