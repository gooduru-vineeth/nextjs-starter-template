'use client';

import { useEffect } from 'react';
import { usePlaybackStore } from '@/store/playback-store';
import { useTTSPlayback } from './useTTSPlayback';

export function usePlaybackShortcuts() {
  const { togglePlay, skipForward, skipBackward } = useTTSPlayback();
  const setPlaybackSpeed = usePlaybackStore((s) => s.setPlaybackSpeed);
  const playbackSpeed = usePlaybackStore((s) => s.playbackSpeed);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (
        target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.isContentEditable
      ) {
        return;
      }

      switch (e.key) {
        case ' ':
          e.preventDefault();
          togglePlay();
          break;
        case 'ArrowRight':
          e.preventDefault();
          skipForward();
          break;
        case 'ArrowLeft':
          e.preventDefault();
          skipBackward();
          break;
        case 'ArrowUp':
          e.preventDefault();
          setPlaybackSpeed(Math.min(4.0, playbackSpeed + 0.1));
          break;
        case 'ArrowDown':
          e.preventDefault();
          setPlaybackSpeed(Math.max(0.5, playbackSpeed - 0.1));
          break;
        case 'Escape':
          e.preventDefault();
          const { stop } = useTTSPlayback();
          stop();
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [togglePlay, skipForward, skipBackward, setPlaybackSpeed, playbackSpeed]);
}
