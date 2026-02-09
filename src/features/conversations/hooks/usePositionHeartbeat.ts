'use client';

import { useEffect, useRef, useCallback } from 'react';
import { usePlaybackStore } from '@/store/playback-store';
import { useReaderStore } from '@/store/reader-store';

const HEARTBEAT_INTERVAL = 30_000;
const DEBOUNCE_DELAY = 5_000;

export function usePositionHeartbeat(conversationId: string) {
  const isPlaying = usePlaybackStore((s) => s.isPlaying);
  const currentSentenceIndex = usePlaybackStore((s) => s.currentSentenceIndex);
  const parsedContent = useReaderStore((s) => s.parsedContent);
  const activeContentType = useReaderStore((s) => s.activeContentType);

  const lastSavedRef = useRef<number>(0);
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const savePosition = useCallback(async () => {
    if (!parsedContent || parsedContent.sentences.length === 0) return;

    const totalSentences = parsedContent.sentences.length;
    const percentage = ((currentSentenceIndex + 1) / totalSentences) * 100;
    const currentSentence = parsedContent.sentences[currentSentenceIndex];

    try {
      await fetch(`/api/conversations/${conversationId}/position`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contentType: activeContentType,
          position: currentSentence?.startOffset ?? 0,
          sentenceIndex: currentSentenceIndex,
          paragraphIndex: currentSentence?.paragraphIndex ?? 0,
          percentage: Math.min(100, Math.round(percentage * 100) / 100)
        })
      });
      lastSavedRef.current = Date.now();
    } catch {
      // Silent fail for heartbeat
    }
  }, [conversationId, currentSentenceIndex, parsedContent, activeContentType]);

  const debouncedSave = useCallback(() => {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }
    debounceTimerRef.current = setTimeout(savePosition, DEBOUNCE_DELAY);
  }, [savePosition]);

  // Periodic heartbeat during playback
  useEffect(() => {
    if (!isPlaying) return;

    const interval = setInterval(() => {
      if (Date.now() - lastSavedRef.current >= HEARTBEAT_INTERVAL) {
        savePosition();
      }
    }, HEARTBEAT_INTERVAL);

    return () => clearInterval(interval);
  }, [isPlaying, savePosition]);

  // Save on pause/stop
  useEffect(() => {
    if (!isPlaying && currentSentenceIndex > 0) {
      debouncedSave();
    }
  }, [isPlaying, currentSentenceIndex, debouncedSave]);

  // Save on page visibility change or unload
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.hidden) {
        savePosition();
      }
    };

    const handleBeforeUnload = () => {
      if (!parsedContent || parsedContent.sentences.length === 0) return;

      const totalSentences = parsedContent.sentences.length;
      const percentage = ((currentSentenceIndex + 1) / totalSentences) * 100;
      const currentSentence = parsedContent.sentences[currentSentenceIndex];

      const data = JSON.stringify({
        contentType: activeContentType,
        position: currentSentence?.startOffset ?? 0,
        sentenceIndex: currentSentenceIndex,
        paragraphIndex: currentSentence?.paragraphIndex ?? 0,
        percentage: Math.min(100, Math.round(percentage * 100) / 100)
      });

      navigator.sendBeacon(
        `/api/conversations/${conversationId}/position`,
        new Blob([data], { type: 'application/json' })
      );
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('beforeunload', handleBeforeUnload);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('beforeunload', handleBeforeUnload);
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, [
    conversationId,
    currentSentenceIndex,
    parsedContent,
    activeContentType,
    savePosition
  ]);
}
