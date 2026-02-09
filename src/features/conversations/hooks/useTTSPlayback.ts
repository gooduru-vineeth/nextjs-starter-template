'use client';

import { useEffect, useRef, useCallback } from 'react';
import { TTSManager } from '@/lib/tts/tts-manager';
import { usePlaybackStore } from '@/store/playback-store';
import { useReaderStore } from '@/store/reader-store';
import type { Sentence } from '../services/content-parser.service';

export function useTTSPlayback() {
  const managerRef = useRef<TTSManager | null>(null);

  const setIsPlaying = usePlaybackStore((s) => s.setIsPlaying);
  const setCurrentSentenceIndex = usePlaybackStore(
    (s) => s.setCurrentSentenceIndex
  );
  const setError = usePlaybackStore((s) => s.setError);
  const playbackSpeed = usePlaybackStore((s) => s.playbackSpeed);
  const currentVoiceId = usePlaybackStore((s) => s.currentVoiceId);
  const isPlaying = usePlaybackStore((s) => s.isPlaying);
  const currentSentenceIndex = usePlaybackStore((s) => s.currentSentenceIndex);

  const setReaderSentence = useReaderStore((s) => s.setCurrentSentence);
  const setReaderPlaying = useReaderStore((s) => s.setIsPlaying);

  const getManager = useCallback((): TTSManager => {
    if (!managerRef.current) {
      managerRef.current = new TTSManager();
    }
    return managerRef.current;
  }, []);

  useEffect(() => {
    const manager = getManager();

    const unsubscribe = manager.on((event) => {
      switch (event.type) {
        case 'sentenceStart':
          if (event.sentenceIndex !== undefined) {
            setCurrentSentenceIndex(event.sentenceIndex);
            setReaderSentence(event.sentenceIndex);
          }
          break;
        case 'sentenceEnd':
          break;
        case 'complete':
          setIsPlaying(false);
          setReaderPlaying(false);
          break;
        case 'error':
          setError(event.error ?? 'Playback error');
          setIsPlaying(false);
          setReaderPlaying(false);
          break;
        case 'pause':
          setIsPlaying(false);
          setReaderPlaying(false);
          break;
        case 'resume':
          setIsPlaying(true);
          setReaderPlaying(true);
          break;
      }
    });

    return () => {
      unsubscribe();
      manager.destroy();
      managerRef.current = null;
    };
  }, [
    getManager,
    setCurrentSentenceIndex,
    setIsPlaying,
    setError,
    setReaderSentence,
    setReaderPlaying
  ]);

  useEffect(() => {
    const manager = getManager();
    manager.setSpeed(playbackSpeed);
  }, [playbackSpeed, getManager]);

  useEffect(() => {
    const manager = getManager();
    manager.setVoice(currentVoiceId);
  }, [currentVoiceId, getManager]);

  const initSentences = useCallback(
    (sentences: Sentence[]) => {
      const manager = getManager();
      manager.setSentences(sentences);
    },
    [getManager]
  );

  const play = useCallback(
    async (startIndex?: number) => {
      const manager = getManager();
      await manager.play(startIndex);
    },
    [getManager]
  );

  const pause = useCallback(() => {
    const manager = getManager();
    manager.pause();
  }, [getManager]);

  const stop = useCallback(() => {
    const manager = getManager();
    manager.stop();
    setIsPlaying(false);
    setReaderPlaying(false);
  }, [getManager, setIsPlaying, setReaderPlaying]);

  const togglePlay = useCallback(async () => {
    if (isPlaying) {
      pause();
    } else {
      await play(currentSentenceIndex);
    }
  }, [isPlaying, pause, play, currentSentenceIndex]);

  const skipForward = useCallback(async () => {
    const manager = getManager();
    await manager.skipForward();
  }, [getManager]);

  const skipBackward = useCallback(async () => {
    const manager = getManager();
    await manager.skipBackward();
  }, [getManager]);

  const seekToSentence = useCallback(
    (index: number) => {
      const manager = getManager();
      manager.seekToSentence(index);
    },
    [getManager]
  );

  return {
    initSentences,
    play,
    pause,
    stop,
    togglePlay,
    skipForward,
    skipBackward,
    seekToSentence,
    isPlaying,
    currentSentenceIndex
  };
}
