import { useEffect, useCallback } from 'react';
import { usePlaybackStore } from '@/store/playback-store';
import type { Section } from '../services/ingestion/types';

interface UsePlaybackShortcutsOptions {
  sections: Section[];
}

export function usePlaybackShortcuts({
  sections
}: UsePlaybackShortcutsOptions): void {
  const totalSections = sections.length;

  const headingIndices = sections.reduce<number[]>((acc, section, index) => {
    if (section.type === 'heading') {
      acc.push(index);
    }
    return acc;
  }, []);

  const handleKeyDown = useCallback(
    (event: KeyboardEvent) => {
      const target = event.target as HTMLElement;
      const tagName = target.tagName.toLowerCase();
      if (
        tagName === 'input' ||
        tagName === 'textarea' ||
        tagName === 'select' ||
        target.isContentEditable
      ) {
        return;
      }

      const isMetaOrCtrl = event.metaKey || event.ctrlKey;

      if (event.code === 'Space' && !event.shiftKey && !isMetaOrCtrl) {
        event.preventDefault();
        usePlaybackStore.getState().togglePlay();
        return;
      }

      if (event.key === 'ArrowRight' && event.shiftKey && !isMetaOrCtrl) {
        event.preventDefault();
        const currentSpeed = usePlaybackStore.getState().speed;
        usePlaybackStore.getState().setSpeed(currentSpeed + 0.25);
        return;
      }

      if (event.key === 'ArrowLeft' && event.shiftKey && !isMetaOrCtrl) {
        event.preventDefault();
        const currentSpeed = usePlaybackStore.getState().speed;
        usePlaybackStore.getState().setSpeed(currentSpeed - 0.25);
        return;
      }

      if (event.key === 'ArrowRight' && isMetaOrCtrl) {
        event.preventDefault();
        const currentIndex = usePlaybackStore.getState().currentParagraphIndex;
        const nextHeading = headingIndices.find((i) => i > currentIndex);
        if (nextHeading !== undefined && nextHeading < totalSections) {
          const section = sections[nextHeading];
          usePlaybackStore.getState().seekTo(section.startOffset, nextHeading);
        }
        return;
      }

      if (event.key === 'ArrowLeft' && isMetaOrCtrl) {
        event.preventDefault();
        const currentIndex = usePlaybackStore.getState().currentParagraphIndex;
        const prevHeadings = headingIndices.filter((i) => i < currentIndex);
        if (prevHeadings.length > 0) {
          const prevHeading = prevHeadings[prevHeadings.length - 1];
          const section = sections[prevHeading];
          usePlaybackStore.getState().seekTo(section.startOffset, prevHeading);
        }
        return;
      }

      if (event.key === 'ArrowRight' && !event.shiftKey && !isMetaOrCtrl) {
        event.preventDefault();
        const currentIndex = usePlaybackStore.getState().currentParagraphIndex;
        if (currentIndex < totalSections - 1) {
          const nextIndex = currentIndex + 1;
          const section = sections[nextIndex];
          usePlaybackStore.getState().seekTo(section.startOffset, nextIndex);
        }
        return;
      }

      if (event.key === 'ArrowLeft' && !event.shiftKey && !isMetaOrCtrl) {
        event.preventDefault();
        const currentIndex = usePlaybackStore.getState().currentParagraphIndex;
        if (currentIndex > 0) {
          const prevIndex = currentIndex - 1;
          const section = sections[prevIndex];
          usePlaybackStore.getState().seekTo(section.startOffset, prevIndex);
        }
        return;
      }
    },
    [sections, headingIndices, totalSections]
  );

  useEffect(() => {
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [handleKeyDown]);
}
