'use client';

import { useAnalyticsData } from '../hooks/useAnalyticsData';
import { StatsCards } from './StatsCards';
import { ActivityHeatmap } from './ActivityHeatmap';
import { ListeningChart } from './ListeningChart';

export function AnalyticsDashboard(): React.ReactNode {
  const { overview, heatmap, isLoading, error } = useAnalyticsData();

  if (error) {
    return (
      <div className='flex h-64 items-center justify-center'>
        <p className='text-muted-foreground text-sm'>{error}</p>
      </div>
    );
  }

  return (
    <div className='space-y-6'>
      <StatsCards overview={overview} isLoading={isLoading} />
      <ActivityHeatmap data={heatmap} isLoading={isLoading} />
      <ListeningChart data={heatmap} isLoading={isLoading} />
    </div>
  );
}
