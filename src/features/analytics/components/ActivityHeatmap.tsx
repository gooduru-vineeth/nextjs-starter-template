'use client';

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription
} from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger
} from '@/components/ui/tooltip';
import type { HeatmapEntry } from '../types';

interface ActivityHeatmapProps {
  data: HeatmapEntry[];
  isLoading: boolean;
}

function getIntensityClass(minutes: number): string {
  if (minutes === 0) return 'bg-muted';
  if (minutes < 5) return 'bg-emerald-200 dark:bg-emerald-900';
  if (minutes < 15) return 'bg-emerald-300 dark:bg-emerald-700';
  if (minutes < 30) return 'bg-emerald-400 dark:bg-emerald-600';
  if (minutes < 60) return 'bg-emerald-500 dark:bg-emerald-500';
  return 'bg-emerald-600 dark:bg-emerald-400';
}

function formatDate(dateStr: string): string {
  const date = new Date(dateStr + 'T00:00:00');
  return date.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric'
  });
}

export function ActivityHeatmap({
  data,
  isLoading
}: ActivityHeatmapProps): React.ReactNode {
  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Activity</CardTitle>
          <CardDescription>Last 90 days</CardDescription>
        </CardHeader>
        <CardContent>
          <Skeleton className='h-32 w-full' />
        </CardContent>
      </Card>
    );
  }

  // Organize data into weeks (columns) with days (rows)
  // Each column is a week, each row is a day of the week (0=Sun, 6=Sat)
  const weeks: (HeatmapEntry | null)[][] = [];
  let currentWeek: (HeatmapEntry | null)[] = [];

  if (data.length > 0) {
    // Fill in the start of the first week with nulls
    const firstDate = new Date(data[0].date + 'T00:00:00');
    const firstDay = firstDate.getDay();
    for (let i = 0; i < firstDay; i++) {
      currentWeek.push(null);
    }

    for (const entry of data) {
      const date = new Date(entry.date + 'T00:00:00');
      const dayOfWeek = date.getDay();

      if (dayOfWeek === 0 && currentWeek.length > 0) {
        weeks.push(currentWeek);
        currentWeek = [];
      }

      currentWeek.push(entry);
    }

    if (currentWeek.length > 0) {
      weeks.push(currentWeek);
    }
  }

  const dayLabels = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  return (
    <Card>
      <CardHeader>
        <CardTitle>Activity</CardTitle>
        <CardDescription>Last 90 days of listening activity</CardDescription>
      </CardHeader>
      <CardContent>
        <TooltipProvider delayDuration={100}>
          <div className='flex gap-1'>
            {/* Day labels */}
            <div className='flex flex-col gap-1 pr-1'>
              {dayLabels.map((label, i) => (
                <div
                  key={label}
                  className='text-muted-foreground flex h-3 items-center text-[10px]'
                >
                  {i % 2 === 1 ? label : ''}
                </div>
              ))}
            </div>

            {/* Heatmap grid */}
            <div className='flex gap-1 overflow-x-auto'>
              {weeks.map((week, weekIndex) => (
                <div key={weekIndex} className='flex flex-col gap-1'>
                  {Array.from({ length: 7 }).map((_, dayIndex) => {
                    const entry =
                      dayIndex < week.length ? week[dayIndex] : null;

                    if (!entry) {
                      return (
                        <div key={dayIndex} className='h-3 w-3 rounded-sm' />
                      );
                    }

                    return (
                      <Tooltip key={dayIndex}>
                        <TooltipTrigger asChild>
                          <div
                            className={`h-3 w-3 rounded-sm ${getIntensityClass(entry.minutes)}`}
                          />
                        </TooltipTrigger>
                        <TooltipContent>
                          <p className='text-xs'>
                            {formatDate(entry.date)}: {entry.minutes} min
                          </p>
                        </TooltipContent>
                      </Tooltip>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>

          {/* Legend */}
          <div className='mt-3 flex items-center gap-1 text-xs'>
            <span className='text-muted-foreground mr-1'>Less</span>
            <div className='bg-muted h-3 w-3 rounded-sm' />
            <div className='h-3 w-3 rounded-sm bg-emerald-200 dark:bg-emerald-900' />
            <div className='h-3 w-3 rounded-sm bg-emerald-300 dark:bg-emerald-700' />
            <div className='h-3 w-3 rounded-sm bg-emerald-400 dark:bg-emerald-600' />
            <div className='h-3 w-3 rounded-sm bg-emerald-500 dark:bg-emerald-500' />
            <div className='h-3 w-3 rounded-sm bg-emerald-600 dark:bg-emerald-400' />
            <span className='text-muted-foreground ml-1'>More</span>
          </div>
        </TooltipProvider>
      </CardContent>
    </Card>
  );
}
