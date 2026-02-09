'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { renderMarkdownText } from '../utils/render-markdown';
import type { AiInteractionResponse } from '../types';

interface TakeawaysPanelProps {
  conversationId: string;
}

export function TakeawaysPanel({
  conversationId
}: TakeawaysPanelProps): React.ReactNode {
  const [takeaways, setTakeaways] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const fetchExisting = useCallback(async (): Promise<void> => {
    try {
      const response = await fetch(
        `/api/conversations/${conversationId}/ai-interactions?type=takeaways`
      );
      if (response.ok) {
        const data = (await response.json()) as AiInteractionResponse[];
        if (data.length > 0) {
          setTakeaways(data[0].output);
        }
      }
    } catch {
      // Silently fail
    }
  }, [conversationId]);

  useEffect(() => {
    void fetchExisting();
  }, [fetchExisting]);

  // Cleanup audio on unmount
  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
    };
  }, []);

  const handleGenerate = async (): Promise<void> => {
    setIsGenerating(true);
    setError(null);

    try {
      const response = await fetch(
        `/api/conversations/${conversationId}/takeaways`,
        { method: 'POST' }
      );

      if (!response.ok) {
        const errorData = (await response.json()) as { error?: string };
        throw new Error(errorData.error ?? 'Failed to extract takeaways');
      }

      const interaction = (await response.json()) as AiInteractionResponse;
      setTakeaways(interaction.output);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Failed to extract takeaways';
      setError(message);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleCopy = async (): Promise<void> => {
    if (!takeaways) return;
    try {
      await navigator.clipboard.writeText(takeaways);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard API may not be available
    }
  };

  const handlePlay = async (): Promise<void> => {
    if (!takeaways) return;

    if (isPlaying && audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
      setIsPlaying(false);
      return;
    }

    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }

    setIsPlaying(true);

    try {
      const response = await fetch('/api/tts/synthesize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: takeaways.slice(0, 4096) })
      });

      if (!response.ok) {
        setIsPlaying(false);
        return;
      }

      const audioBlob = await response.blob();
      const audioUrl = URL.createObjectURL(audioBlob);
      const audio = new Audio(audioUrl);
      audioRef.current = audio;

      audio.addEventListener('ended', () => {
        setIsPlaying(false);
        audioRef.current = null;
        URL.revokeObjectURL(audioUrl);
      });

      await audio.play();
    } catch {
      setIsPlaying(false);
    }
  };

  return (
    <div className='border-t pt-4'>
      <div className='flex items-center justify-between'>
        <h4 className='text-sm font-medium'>Key Takeaways</h4>
        {takeaways && (
          <div className='flex gap-1'>
            <Button
              variant='ghost'
              size='sm'
              className='h-7 px-2 text-xs'
              onClick={() => void handleCopy()}
            >
              {copied ? 'Copied!' : 'Copy'}
            </Button>
            <Button
              variant='ghost'
              size='sm'
              className='h-7 px-2 text-xs'
              onClick={() => void handlePlay()}
            >
              {isPlaying ? 'Stop' : 'Play'}
            </Button>
          </div>
        )}
      </div>

      {error && (
        <div className='mt-2 rounded-md bg-red-50 p-3 text-sm text-red-600 dark:bg-red-950 dark:text-red-400'>
          {error}
        </div>
      )}

      {takeaways ? (
        <div className='prose prose-sm dark:prose-invert mt-2 max-w-none'>
          {renderMarkdownText(takeaways)}
        </div>
      ) : (
        <Button
          onClick={() => void handleGenerate()}
          disabled={isGenerating}
          variant='outline'
          size='sm'
          className='mt-2 w-full'
        >
          {isGenerating ? (
            <span className='flex items-center gap-2'>
              <span className='inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent' />
              Extracting...
            </span>
          ) : (
            'Extract Key Takeaways'
          )}
        </Button>
      )}
    </div>
  );
}
