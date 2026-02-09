'use client';

import { useEffect, useRef, useCallback } from 'react';
import { usePlaybackStore } from '@/store/playback-store';

interface UsePlaybackSessionOptions {
  conversationId: string;
}

export function usePlaybackSession({
  conversationId
}: UsePlaybackSessionOptions): void {
  const isPlaying = usePlaybackStore((s) => s.isPlaying);
  const sessionIdRef = useRef<string | null>(null);
  const isStartingRef = useRef(false);

  const startSession = useCallback(async (): Promise<void> => {
    if (sessionIdRef.current || isStartingRef.current) return;
    isStartingRef.current = true;

    try {
      const currentOffset = usePlaybackStore.getState().currentOffset;
      const response = await fetch('/api/analytics/sessions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          conversationId,
          startOffset: currentOffset
        })
      });

      if (response.ok) {
        const result = await response.json();
        sessionIdRef.current = result.data?.id ?? null;
      }
    } catch {
      // Fire-and-forget: don't impact playback
    } finally {
      isStartingRef.current = false;
    }
  }, [conversationId]);

  const endSession = useCallback(async (): Promise<void> => {
    const sessionId = sessionIdRef.current;
    if (!sessionId) return;
    sessionIdRef.current = null;

    try {
      const currentOffset = usePlaybackStore.getState().currentOffset;
      await fetch(`/api/analytics/sessions/${sessionId}/end`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ endOffset: currentOffset })
      });
    } catch {
      // Silently fail
    }
  }, []);

  const endSessionKeepalive = useCallback((): void => {
    const sessionId = sessionIdRef.current;
    if (!sessionId) return;
    sessionIdRef.current = null;

    try {
      const currentOffset = usePlaybackStore.getState().currentOffset;
      fetch(`/api/analytics/sessions/${sessionId}/end`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ endOffset: currentOffset }),
        keepalive: true
      });
    } catch {
      // Silently fail
    }
  }, []);

  // Start/end sessions based on play state
  useEffect(() => {
    if (isPlaying) {
      startSession();
    } else {
      endSession();
    }
  }, [isPlaying, startSession, endSession]);

  // End session on unmount if playing
  useEffect(() => {
    return () => {
      if (sessionIdRef.current) {
        endSessionKeepalive();
      }
    };
  }, [endSessionKeepalive]);

  // End session on beforeunload if playing
  useEffect(() => {
    const handleBeforeUnload = (): void => {
      if (sessionIdRef.current) {
        endSessionKeepalive();
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, [endSessionKeepalive]);
}
