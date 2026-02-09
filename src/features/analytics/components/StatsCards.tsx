'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import type { UserOverview } from '../types';

interface StatsCardsProps {
  overview: UserOverview | null;
  isLoading: boolean;
}

function formatListeningTime(seconds: number): string {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);

  if (hours > 0) {
    return `${hours}h ${minutes}m`;
  }
  return `${minutes}m`;
}

export function StatsCards({
  overview,
  isLoading
}: StatsCardsProps): React.ReactNode {
  if (isLoading) {
    return (
      <div className='grid gap-4 md:grid-cols-2 lg:grid-cols-4'>
        {Array.from({ length: 4 }).map((_, i) => (
          <Card key={i}>
            <CardHeader className='pb-2'>
              <Skeleton className='h-4 w-24' />
            </CardHeader>
            <CardContent>
              <Skeleton className='h-8 w-16' />
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  const stats = [
    {
      title: 'Total Listening Time',
      value: formatListeningTime(overview?.totalListeningSeconds ?? 0),
      description: `${overview?.documentsInProgress ?? 0} in progress`
    },
    {
      title: 'Documents Completed',
      value: String(overview?.documentsCompleted ?? 0),
      description: 'Finished reading'
    },
    {
      title: 'Current Streak',
      value: `${overview?.currentStreak ?? 0} days`,
      description: `Longest: ${overview?.longestStreak ?? 0} days`
    },
    {
      title: 'Average Speed',
      value: `${overview?.averageSpeed ?? 1.0}x`,
      description: 'Playback speed'
    }
  ];

  return (
    <div className='grid gap-4 md:grid-cols-2 lg:grid-cols-4'>
      {stats.map((stat) => (
        <Card key={stat.title}>
          <CardHeader className='pb-2'>
            <CardTitle className='text-muted-foreground text-sm font-medium'>
              {stat.title}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className='text-2xl font-bold'>{stat.value}</div>
            <p className='text-muted-foreground text-xs'>{stat.description}</p>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
