'use client';

import { useEffect, useRef, useCallback } from 'react';
import { usePlaybackStore } from '@/store/playback-store';
import { toast } from 'sonner';

interface UseProgressSyncOptions {
  conversationId: string;
  totalSections: number;
  syncIntervalMs?: number;
}

interface ProgressPayload {
  characterOffset: number;
  paragraphIndex: number;
  percentComplete: number;
  playbackSpeed: number;
  voiceId: string | null;
}

function buildProgressUrl(conversationId: string): string {
  return `/api/conversations/${conversationId}/progress`;
}

function clampPercent(value: number): number {
  return Math.min(100, Math.max(0, value));
}

export function useProgressSync({
  conversationId,
  totalSections,
  syncIntervalMs = 120000
}: UseProgressSyncOptions): void {
  const isPlaying = usePlaybackStore((s) => s.isPlaying);
  const seekTo = usePlaybackStore((s) => s.seekTo);
  const setSpeed = usePlaybackStore((s) => s.setSpeed);
  const setVoice = usePlaybackStore((s) => s.setVoice);

  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const lastSaveRef = useRef<number>(0);
  const isMountedRef = useRef(true);
  const hasLoadedRef = useRef(false);

  const MIN_SAVE_INTERVAL_MS = 5000;

  const getProgressPayload = useCallback((): ProgressPayload => {
    const state = usePlaybackStore.getState();
    const percent =
      totalSections > 0
        ? clampPercent((state.currentParagraphIndex / totalSections) * 100)
        : 0;

    return {
      characterOffset: state.currentOffset,
      paragraphIndex: state.currentParagraphIndex,
      percentComplete: percent,
      playbackSpeed: state.speed,
      voiceId: state.voiceId
    };
  }, [totalSections]);

  const saveProgress = useCallback(async (): Promise<void> => {
    const now = Date.now();
    if (now - lastSaveRef.current < MIN_SAVE_INTERVAL_MS) {
      return;
    }
    lastSaveRef.current = now;

    const payload = getProgressPayload();
    try {
      await fetch(buildProgressUrl(conversationId), {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
    } catch {
      // Silently fail — progress sync is best-effort
    }
  }, [conversationId, getProgressPayload]);

  const saveProgressKeepalive = useCallback((): void => {
    const payload = getProgressPayload();
    try {
      fetch(buildProgressUrl(conversationId), {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        keepalive: true
      });
    } catch {
      // Silently fail
    }
  }, [conversationId, getProgressPayload]);

  // Load progress on mount
  useEffect(() => {
    if (hasLoadedRef.current) return;
    hasLoadedRef.current = true;

    const loadProgress = async (): Promise<void> => {
      try {
        const response = await fetch(buildProgressUrl(conversationId));
        if (!response.ok) return;

        const result = await response.json();
        const progress = result.data;

        if (!progress || !isMountedRef.current) return;

        const paragraphIndex = progress.paragraphIndex ?? 0;
        const characterOffset = progress.characterOffset ?? 0;

        if (paragraphIndex > 0 || characterOffset > 0) {
          seekTo(characterOffset, paragraphIndex);

          if (progress.playbackSpeed && progress.playbackSpeed !== 1.0) {
            setSpeed(progress.playbackSpeed);
          }

          if (progress.voiceId) {
            setVoice(progress.voiceId);
          }

          toast('Resuming from where you left off', {
            action: {
              label: 'Restart',
              onClick: () => seekTo(0, 0)
            }
          });
        }
      } catch {
        // Silently fail — first visit is fine
      }
    };

    loadProgress();
  }, [conversationId, seekTo, setSpeed, setVoice]);

  // Auto-sync during playback via interval
  useEffect(() => {
    if (isPlaying) {
      intervalRef.current = setInterval(() => {
        saveProgress();
      }, syncIntervalMs);
    } else {
      // On pause — save immediately and clear interval
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
      // Save once on pause (only after initial load)
      if (hasLoadedRef.current) {
        saveProgress();
      }
    }

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, [isPlaying, syncIntervalMs, saveProgress]);

  // Save on beforeunload
  useEffect(() => {
    const handleBeforeUnload = (): void => {
      saveProgressKeepalive();
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, [saveProgressKeepalive]);

  // Save on visibilitychange (tab hidden)
  useEffect(() => {
    const handleVisibilityChange = (): void => {
      if (document.hidden) {
        saveProgress();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [saveProgress]);

  // Cleanup on unmount
  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);
}
