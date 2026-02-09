'use client';

import { useRef, useCallback, useEffect, useState } from 'react';
import { usePlaybackStore } from '@/store/playback-store';
import type { Section } from '@/features/conversations/services/ingestion/types';

interface UseAudioEngineOptions {
  sections: Section[];
  conversationId: string;
}

interface UseAudioEngineReturn {
  play: () => void;
  pause: () => void;
  seekToSection: (index: number) => void;
  isReady: boolean;
}

interface AudioCache {
  blobUrl: string;
  paragraphIndex: number;
}

async function fetchAudio(
  text: string,
  voiceId: string,
  speed: number
): Promise<Blob> {
  const response = await fetch('/api/tts/synthesize', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text, voiceId, speed })
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => null);
    const message =
      errorData && typeof errorData === 'object' && 'error' in errorData
        ? String(errorData.error)
        : 'TTS synthesis failed';
    throw new Error(message);
  }

  return response.blob();
}

export function useAudioEngine({
  sections,
  conversationId
}: UseAudioEngineOptions): UseAudioEngineReturn {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const cacheRef = useRef<AudioCache | null>(null);
  const nextCacheRef = useRef<AudioCache | null>(null);
  const isPlayingIntentRef = useRef(false);
  const [isReady, setIsReady] = useState(false);

  // Initialize audio element
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const audio = new Audio();
    audioRef.current = audio;
    setIsReady(true);

    return () => {
      audio.pause();
      audio.src = '';

      // Revoke cached blob URLs
      if (cacheRef.current) {
        URL.revokeObjectURL(cacheRef.current.blobUrl);
        cacheRef.current = null;
      }
      if (nextCacheRef.current) {
        URL.revokeObjectURL(nextCacheRef.current.blobUrl);
        nextCacheRef.current = null;
      }
    };
  }, [conversationId]);

  // Clean up caches when sections change
  useEffect(() => {
    if (cacheRef.current) {
      URL.revokeObjectURL(cacheRef.current.blobUrl);
      cacheRef.current = null;
    }
    if (nextCacheRef.current) {
      URL.revokeObjectURL(nextCacheRef.current.blobUrl);
      nextCacheRef.current = null;
    }
  }, [sections]);

  const prefetchNext = useCallback(
    (currentIndex: number) => {
      const nextIndex = currentIndex + 1;
      if (nextIndex >= sections.length) return;
      if (nextCacheRef.current?.paragraphIndex === nextIndex) return;

      const nextSection = sections[nextIndex];
      const voiceId = usePlaybackStore.getState().voiceId ?? 'alloy';
      const speed = usePlaybackStore.getState().speed;

      fetchAudio(nextSection.content, voiceId, speed)
        .then((blob) => {
          // Revoke old next cache if it exists
          if (nextCacheRef.current) {
            URL.revokeObjectURL(nextCacheRef.current.blobUrl);
          }
          nextCacheRef.current = {
            blobUrl: URL.createObjectURL(blob),
            paragraphIndex: nextIndex
          };
        })
        .catch(() => {
          // Silently fail prefetch - it's an optimization
        });
    },
    [sections]
  );

  const playSection = useCallback(
    async (index: number) => {
      const audio = audioRef.current;
      if (!audio || index >= sections.length || index < 0) return;

      const store = usePlaybackStore.getState();
      const voiceId = store.voiceId ?? 'alloy';
      const speed = store.speed;
      const section = sections[index];

      store.setBuffering(true);

      try {
        let blobUrl: string;

        // Check if we have this section pre-cached
        if (nextCacheRef.current?.paragraphIndex === index) {
          blobUrl = nextCacheRef.current.blobUrl;
          nextCacheRef.current = null;
        } else if (cacheRef.current?.paragraphIndex === index) {
          blobUrl = cacheRef.current.blobUrl;
        } else {
          const blob = await fetchAudio(section.content, voiceId, speed);
          blobUrl = URL.createObjectURL(blob);
        }

        // Revoke old current cache if different
        if (cacheRef.current && cacheRef.current.blobUrl !== blobUrl) {
          URL.revokeObjectURL(cacheRef.current.blobUrl);
        }

        cacheRef.current = { blobUrl, paragraphIndex: index };

        audio.src = blobUrl;
        audio.playbackRate = speed;

        await audio.play();

        usePlaybackStore.getState().play();
        usePlaybackStore.getState().seekTo(section.startOffset, index);
        usePlaybackStore.getState().setBuffering(false);

        // Pre-fetch the next section
        prefetchNext(index);
      } catch (error) {
        usePlaybackStore.getState().setBuffering(false);
        usePlaybackStore.getState().pause();
        isPlayingIntentRef.current = false;
        // Re-throw only if not an abort
        if (error instanceof Error && error.name !== 'AbortError') {
          console.error('TTS playback error:', error.message);
        }
      }
    },
    [sections, prefetchNext]
  );

  // Handle audio ended event - advance to next section
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const handleEnded = (): void => {
      if (!isPlayingIntentRef.current) return;

      const currentIndex = usePlaybackStore.getState().currentParagraphIndex;
      const nextIndex = currentIndex + 1;

      if (nextIndex < sections.length) {
        usePlaybackStore
          .getState()
          .seekTo(sections[nextIndex].startOffset, nextIndex);
        playSection(nextIndex);
      } else {
        // Reached end of content
        isPlayingIntentRef.current = false;
        usePlaybackStore.getState().pause();
      }
    };

    audio.addEventListener('ended', handleEnded);
    return () => {
      audio.removeEventListener('ended', handleEnded);
    };
  }, [sections, playSection]);

  // Sync playbackRate when speed changes in the store
  useEffect(() => {
    const unsubscribe = usePlaybackStore.subscribe((state, prevState) => {
      if (state.speed !== prevState.speed && audioRef.current) {
        audioRef.current.playbackRate = state.speed;
      }
    });
    return unsubscribe;
  }, []);

  const play = useCallback((): void => {
    isPlayingIntentRef.current = true;
    const currentIndex = usePlaybackStore.getState().currentParagraphIndex;
    playSection(currentIndex);
  }, [playSection]);

  const pause = useCallback((): void => {
    isPlayingIntentRef.current = false;
    const audio = audioRef.current;
    if (audio) {
      audio.pause();
    }
    usePlaybackStore.getState().pause();
  }, []);

  const seekToSection = useCallback(
    (index: number): void => {
      if (index < 0 || index >= sections.length) return;

      const section = sections[index];
      usePlaybackStore.getState().seekTo(section.startOffset, index);

      const audio = audioRef.current;
      if (audio) {
        audio.pause();
      }

      if (isPlayingIntentRef.current) {
        playSection(index);
      }
    },
    [sections, playSection]
  );

  return {
    play,
    pause,
    seekToSection,
    isReady
  };
}
