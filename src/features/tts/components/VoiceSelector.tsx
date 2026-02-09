'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { usePlaybackStore } from '@/store/playback-store';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Popover,
  PopoverContent,
  PopoverTrigger
} from '@/components/ui/popover';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger
} from '@/components/ui/tooltip';
import {
  IconMicrophone,
  IconPlayerPlayFilled,
  IconCheck
} from '@tabler/icons-react';
import type { Voice } from '../types';

const PREVIEW_TEXT = 'The quick brown fox jumps over the lazy dog';

function GenderBadge({ gender }: { gender: Voice['gender'] }): React.ReactNode {
  const variantMap: Record<
    Voice['gender'],
    'default' | 'secondary' | 'outline'
  > = {
    male: 'default',
    female: 'secondary',
    neutral: 'outline'
  };

  return (
    <Badge variant={variantMap[gender]} className='text-xs'>
      {gender}
    </Badge>
  );
}

export function VoiceSelector(): React.ReactNode {
  const [voices, setVoices] = useState<Voice[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [previewingId, setPreviewingId] = useState<string | null>(null);
  const previewAudioRef = useRef<HTMLAudioElement | null>(null);
  const previewBlobUrlRef = useRef<string | null>(null);

  const currentVoiceId = usePlaybackStore((s) => s.voiceId);
  const setVoice = usePlaybackStore((s) => s.setVoice);

  const selectedVoice = voices.find((v) => v.id === currentVoiceId);

  useEffect(() => {
    if (!isOpen) return;

    setIsLoading(true);
    fetch('/api/tts/voices')
      .then(async (res) => {
        if (!res.ok) throw new Error('Failed to fetch voices');
        const data: Voice[] = await res.json();
        setVoices(data);
      })
      .catch(() => {
        // Silently fail - voices will just be empty
      })
      .finally(() => {
        setIsLoading(false);
      });
  }, [isOpen]);

  // Cleanup preview audio on unmount
  useEffect(() => {
    return () => {
      if (previewAudioRef.current) {
        previewAudioRef.current.pause();
        previewAudioRef.current = null;
      }
      if (previewBlobUrlRef.current) {
        URL.revokeObjectURL(previewBlobUrlRef.current);
        previewBlobUrlRef.current = null;
      }
    };
  }, []);

  const handlePreview = useCallback(async (voiceId: string) => {
    // Stop any existing preview
    if (previewAudioRef.current) {
      previewAudioRef.current.pause();
    }
    if (previewBlobUrlRef.current) {
      URL.revokeObjectURL(previewBlobUrlRef.current);
      previewBlobUrlRef.current = null;
    }

    setPreviewingId(voiceId);

    try {
      const response = await fetch('/api/tts/synthesize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: PREVIEW_TEXT,
          voiceId,
          speed: 1.0
        })
      });

      if (!response.ok) throw new Error('Preview failed');

      const blob = await response.blob();
      const blobUrl = URL.createObjectURL(blob);
      previewBlobUrlRef.current = blobUrl;

      const audio = new Audio(blobUrl);
      previewAudioRef.current = audio;

      audio.addEventListener('ended', () => {
        setPreviewingId(null);
      });

      await audio.play();
    } catch {
      setPreviewingId(null);
    }
  }, []);

  const handleSelectVoice = useCallback(
    (voiceId: string) => {
      setVoice(voiceId);
    },
    [setVoice]
  );

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <Tooltip>
        <TooltipTrigger asChild>
          <PopoverTrigger asChild>
            <Button variant='ghost' size='icon' aria-label='Select voice'>
              <IconMicrophone className='size-4' />
            </Button>
          </PopoverTrigger>
        </TooltipTrigger>
        <TooltipContent>
          {selectedVoice ? `Voice: ${selectedVoice.name}` : 'Select voice'}
        </TooltipContent>
      </Tooltip>

      <PopoverContent className='w-72 p-0' align='end'>
        <div className='border-b px-3 py-2'>
          <h4 className='text-sm font-semibold'>Select Voice</h4>
          <p className='text-muted-foreground text-xs'>
            Choose a voice for text-to-speech
          </p>
        </div>

        <div className='max-h-64 overflow-y-auto p-1'>
          {isLoading ? (
            <div className='flex items-center justify-center py-6'>
              <p className='text-muted-foreground text-sm'>Loading voices...</p>
            </div>
          ) : voices.length === 0 ? (
            <div className='flex items-center justify-center py-6'>
              <p className='text-muted-foreground text-sm'>
                No voices available
              </p>
            </div>
          ) : (
            voices.map((voice) => {
              const isSelected = voice.id === currentVoiceId;
              const isPreviewing = previewingId === voice.id;

              return (
                <div
                  key={voice.id}
                  className='hover:bg-accent flex items-center gap-2 rounded-md px-2 py-1.5'
                >
                  <button
                    type='button'
                    className='flex flex-1 items-center gap-2 text-left'
                    onClick={() => handleSelectVoice(voice.id)}
                  >
                    <div className='flex size-4 shrink-0 items-center justify-center'>
                      {isSelected && (
                        <IconCheck className='text-primary size-4' />
                      )}
                    </div>
                    <div className='flex flex-1 items-center gap-2'>
                      <span className='text-sm font-medium'>{voice.name}</span>
                      <GenderBadge gender={voice.gender} />
                      <span className='text-muted-foreground text-xs'>
                        {voice.language}
                      </span>
                    </div>
                  </button>

                  <Button
                    variant='ghost'
                    size='icon'
                    className='size-7 shrink-0'
                    onClick={() => handlePreview(voice.id)}
                    disabled={isPreviewing}
                    aria-label={`Preview ${voice.name}`}
                  >
                    <IconPlayerPlayFilled
                      className={`size-3 ${isPreviewing ? 'animate-pulse' : ''}`}
                    />
                  </Button>
                </div>
              );
            })
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}
