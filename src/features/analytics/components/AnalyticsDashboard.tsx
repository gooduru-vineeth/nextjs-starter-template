'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle
} from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

interface ConversationSummary {
  id: string;
  readingProgress: number;
  status: string;
  updatedAt: string;
}

interface AnalyticsData {
  totalConversations: number;
  averageProgress: number;
  mostRecentActivity: string | null;
}

export function AnalyticsDashboard() {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const fetchAnalytics = useCallback(async (): Promise<void> => {
    try {
      setIsLoading(true);
      const res = await fetch('/api/conversations');
      if (!res.ok) {
        setData({
          totalConversations: 0,
          averageProgress: 0,
          mostRecentActivity: null
        });
        return;
      }

      const json = (await res.json()) as {
        conversations: ConversationSummary[];
      };
      const conversations = json.conversations;

      const totalConversations = conversations.length;
      const averageProgress =
        totalConversations > 0
          ? Math.round(
              conversations.reduce(
                (sum: number, c: ConversationSummary) =>
                  sum + c.readingProgress,
                0
              ) / totalConversations
            )
          : 0;

      const sorted = [...conversations].sort(
        (a: ConversationSummary, b: ConversationSummary) =>
          new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
      );
      const mostRecentActivity = sorted[0]?.updatedAt ?? null;

      setData({
        totalConversations,
        averageProgress,
        mostRecentActivity
      });
    } catch {
      setData({
        totalConversations: 0,
        averageProgress: 0,
        mostRecentActivity: null
      });
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchAnalytics();
  }, [fetchAnalytics]);

  if (isLoading) {
    return (
      <div className='grid gap-4 md:grid-cols-3'>
        {[1, 2, 3].map((i) => (
          <Card key={i}>
            <CardHeader>
              <Skeleton className='h-4 w-32' />
            </CardHeader>
            <CardContent>
              <Skeleton className='h-8 w-16' />
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  const formatDate = (dateStr: string | null): string => {
    if (!dateStr) return 'No activity yet';
    return new Date(dateStr).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <div className='grid gap-4 md:grid-cols-3'>
      <Card>
        <CardHeader>
          <CardTitle>Total Conversations</CardTitle>
          <CardDescription>All your reading items</CardDescription>
        </CardHeader>
        <CardContent>
          <p className='text-3xl font-bold'>{data?.totalConversations ?? 0}</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Average Progress</CardTitle>
          <CardDescription>Reading progress across all items</CardDescription>
        </CardHeader>
        <CardContent>
          <p className='text-3xl font-bold'>{data?.averageProgress ?? 0}%</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Most Recent Activity</CardTitle>
          <CardDescription>Last update timestamp</CardDescription>
        </CardHeader>
        <CardContent>
          <p className='text-lg font-medium'>
            {formatDate(data?.mostRecentActivity ?? null)}
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
