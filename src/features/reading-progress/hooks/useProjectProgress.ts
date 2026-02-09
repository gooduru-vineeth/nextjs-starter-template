'use client';

import { useState, useEffect, useCallback } from 'react';

interface ProjectProgressMap {
  [conversationId: string]: number;
}

interface UseProjectProgressReturn {
  progressMap: ProjectProgressMap;
  isLoading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
}

export function useProjectProgress(
  projectId: string
): UseProjectProgressReturn {
  const [progressMap, setProgressMap] = useState<ProjectProgressMap>({});
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchProgress = useCallback(async (): Promise<void> => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await fetch(`/api/projects/${projectId}/progress`);
      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Failed to fetch progress');
      }

      const result = await response.json();
      const progressList = result.data as Array<{
        conversationId: string;
        percentComplete: number | null;
      }>;

      const map: ProjectProgressMap = {};
      for (const item of progressList) {
        map[item.conversationId] = item.percentComplete ?? 0;
      }
      setProgressMap(map);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch progress');
    } finally {
      setIsLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    fetchProgress();
  }, [fetchProgress]);

  return { progressMap, isLoading, error, refetch: fetchProgress };
}
