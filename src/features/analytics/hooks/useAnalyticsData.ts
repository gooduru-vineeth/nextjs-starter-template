'use client';

import { useState, useEffect, useCallback } from 'react';
import type { UserOverview, HeatmapEntry } from '../types';

interface AnalyticsData {
  overview: UserOverview | null;
  heatmap: HeatmapEntry[];
  isLoading: boolean;
  error: string | null;
  refresh: () => void;
}

export function useAnalyticsData(): AnalyticsData {
  const [overview, setOverview] = useState<UserOverview | null>(null);
  const [heatmap, setHeatmap] = useState<HeatmapEntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(async (): Promise<void> => {
    setIsLoading(true);
    setError(null);

    try {
      const [overviewRes, heatmapRes] = await Promise.all([
        fetch('/api/analytics/overview'),
        fetch('/api/analytics/heatmap?days=90')
      ]);

      if (!overviewRes.ok || !heatmapRes.ok) {
        throw new Error('Failed to load analytics data');
      }

      const [overviewData, heatmapData] = await Promise.all([
        overviewRes.json(),
        heatmapRes.json()
      ]);

      setOverview(overviewData.data);
      setHeatmap(heatmapData.data);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Failed to load analytics';
      setError(message);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  return { overview, heatmap, isLoading, error, refresh: fetchData };
}
