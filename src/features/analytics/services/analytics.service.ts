import { db } from '@/lib/db';
import {
  readingProgress,
  playbackSessions,
  aiInteractions,
  annotations
} from '@/lib/db/schema';
import { eq, and, gte, sql, count } from 'drizzle-orm';
import { playbackSessionRepository } from '../repositories/playback-session.repository';

interface UserOverview {
  totalListeningSeconds: number;
  documentsCompleted: number;
  documentsInProgress: number;
  currentStreak: number;
  longestStreak: number;
  averageSpeed: number;
}

interface HeatmapEntry {
  date: string;
  minutes: number;
}

interface ConversationStats {
  totalTimeSeconds: number;
  sessionsCount: number;
  aiInteractionsCount: number;
  annotationsCount: number;
}

function calculateStreaks(sortedDates: string[]): {
  current: number;
  longest: number;
} {
  if (sortedDates.length === 0) {
    return { current: 0, longest: 0 };
  }

  let currentStreak = 1;
  let longestStreak = 1;
  let tempStreak = 1;

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);

  const lastDate = new Date(sortedDates[sortedDates.length - 1]);
  lastDate.setHours(0, 0, 0, 0);

  // Current streak: must include today or yesterday
  const lastDateStr = lastDate.toISOString().split('T')[0];
  const todayStr = today.toISOString().split('T')[0];
  const yesterdayStr = yesterday.toISOString().split('T')[0];

  const isRecentlyActive =
    lastDateStr === todayStr || lastDateStr === yesterdayStr;

  // Calculate consecutive streaks from the end
  for (let i = sortedDates.length - 1; i > 0; i--) {
    const current = new Date(sortedDates[i]);
    const previous = new Date(sortedDates[i - 1]);
    current.setHours(0, 0, 0, 0);
    previous.setHours(0, 0, 0, 0);

    const diffDays = Math.round(
      (current.getTime() - previous.getTime()) / (1000 * 60 * 60 * 24)
    );

    if (diffDays === 1) {
      tempStreak++;
    } else {
      if (tempStreak > longestStreak) {
        longestStreak = tempStreak;
      }
      tempStreak = 1;
    }
  }

  if (tempStreak > longestStreak) {
    longestStreak = tempStreak;
  }

  // Calculate current streak from the end
  if (isRecentlyActive) {
    currentStreak = 1;
    for (let i = sortedDates.length - 1; i > 0; i--) {
      const current = new Date(sortedDates[i]);
      const previous = new Date(sortedDates[i - 1]);
      current.setHours(0, 0, 0, 0);
      previous.setHours(0, 0, 0, 0);

      const diffDays = Math.round(
        (current.getTime() - previous.getTime()) / (1000 * 60 * 60 * 24)
      );

      if (diffDays === 1) {
        currentStreak++;
      } else {
        break;
      }
    }
  } else {
    currentStreak = 0;
  }

  return { current: currentStreak, longest: longestStreak };
}

export const analyticsService = {
  async getUserOverview(userId: string): Promise<UserOverview> {
    // Total listening time
    const totalListeningSeconds =
      await playbackSessionRepository.getTotalDuration(userId);

    // Documents completed (percentComplete >= 95)
    const completedResult = await db
      .select({ count: count() })
      .from(readingProgress)
      .where(
        and(
          eq(readingProgress.userId, userId),
          gte(readingProgress.percentComplete, 95)
        )
      );
    const documentsCompleted = Number(completedResult[0]?.count ?? 0);

    // Documents in progress (0 < percentComplete < 95)
    const inProgressResult = await db
      .select({ count: count() })
      .from(readingProgress)
      .where(
        and(
          eq(readingProgress.userId, userId),
          gte(readingProgress.percentComplete, 0.01),
          sql`${readingProgress.percentComplete} < 95`
        )
      );
    const documentsInProgress = Number(inProgressResult[0]?.count ?? 0);

    // Average playback speed
    const speedResult = await db
      .select({
        avgSpeed:
          sql<number>`COALESCE(AVG(${readingProgress.playbackSpeed}), 1.0)`.as(
            'avg_speed'
          )
      })
      .from(readingProgress)
      .where(eq(readingProgress.userId, userId));
    const averageSpeed =
      Math.round(Number(speedResult[0]?.avgSpeed ?? 1.0) * 10) / 10;

    // Streaks
    const activeDates =
      await playbackSessionRepository.getDistinctActiveDates(userId);
    const { current, longest } = calculateStreaks(activeDates);

    return {
      totalListeningSeconds,
      documentsCompleted,
      documentsInProgress,
      currentStreak: current,
      longestStreak: longest,
      averageSpeed
    };
  },

  async getActivityHeatmap(
    userId: string,
    days: number
  ): Promise<HeatmapEntry[]> {
    const from = new Date();
    from.setDate(from.getDate() - days);
    from.setHours(0, 0, 0, 0);

    const to = new Date();
    to.setHours(23, 59, 59, 999);

    const dailyDurations = await playbackSessionRepository.getDailyDurations(
      userId,
      { from, to }
    );

    // Fill in missing dates with 0 minutes
    const result: HeatmapEntry[] = [];
    const dataMap = new Map<string, number>();

    for (const entry of dailyDurations) {
      dataMap.set(entry.date, entry.totalSeconds);
    }

    for (let i = 0; i <= days; i++) {
      const d = new Date();
      d.setDate(d.getDate() - (days - i));
      const dateStr = d.toISOString().split('T')[0];
      const totalSeconds = dataMap.get(dateStr) ?? 0;
      result.push({
        date: dateStr,
        minutes: Math.round(totalSeconds / 60)
      });
    }

    return result;
  },

  async getConversationStats(
    conversationId: string,
    userId: string
  ): Promise<ConversationStats> {
    // Playback stats
    const playbackStats = await playbackSessionRepository.getConversationStats(
      conversationId,
      userId
    );

    // AI interactions count
    const aiResult = await db
      .select({ count: count() })
      .from(aiInteractions)
      .where(
        and(
          eq(aiInteractions.conversationId, conversationId),
          eq(aiInteractions.userId, userId)
        )
      );
    const aiInteractionsCount = Number(aiResult[0]?.count ?? 0);

    // Annotations count
    const annotationsResult = await db
      .select({ count: count() })
      .from(annotations)
      .where(
        and(
          eq(annotations.conversationId, conversationId),
          eq(annotations.userId, userId)
        )
      );
    const annotationsCount = Number(annotationsResult[0]?.count ?? 0);

    return {
      totalTimeSeconds: playbackStats.totalTimeSeconds,
      sessionsCount: playbackStats.sessionsCount,
      aiInteractionsCount,
      annotationsCount
    };
  }
};
