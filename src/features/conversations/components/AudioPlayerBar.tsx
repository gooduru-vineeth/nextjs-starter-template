'use client';

import { useCallback } from 'react';
import { usePlaybackStore } from '@/store/playback-store';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger
} from '@/components/ui/tooltip';
import {
  IconPlayerPlayFilled,
  IconPlayerPauseFilled,
  IconPlayerSkipBack,
  IconPlayerSkipForward
} from '@tabler/icons-react';
import { VoiceSelector } from '@/features/tts/components/VoiceSelector';

interface AudioPlayerBarProps {
  totalParagraphs: number;
  onPlay?: () => void;
  onPause?: () => void;
  onSeek?: (index: number) => void;
}

const SPEED_OPTIONS = ['0.5', '0.75', '1.0', '1.25', '1.5', '2.0', '3.0'];

function formatTime(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function AudioPlayerBar({
  totalParagraphs,
  onPlay,
  onPause,
  onSeek
}: AudioPlayerBarProps): React.ReactNode {
  const isPlaying = usePlaybackStore((s) => s.isPlaying);
  const isBuffering = usePlaybackStore((s) => s.isBuffering);
  const currentParagraphIndex = usePlaybackStore(
    (s) => s.currentParagraphIndex
  );
  const speed = usePlaybackStore((s) => s.speed);
  const duration = usePlaybackStore((s) => s.duration);
  const skipForward = usePlaybackStore((s) => s.skipForward);
  const skipBackward = usePlaybackStore((s) => s.skipBackward);
  const seekTo = usePlaybackStore((s) => s.seekTo);
  const setSpeed = usePlaybackStore((s) => s.setSpeed);

  const progressPercent =
    totalParagraphs > 0
      ? (currentParagraphIndex / Math.max(totalParagraphs - 1, 1)) * 100
      : 0;

  const currentTime = duration > 0 ? (progressPercent / 100) * duration : 0;

  const handleTogglePlay = useCallback(() => {
    if (isPlaying) {
      onPause?.();
    } else {
      onPlay?.();
    }
  }, [isPlaying, onPlay, onPause]);

  const handleSliderChange = useCallback(
    (values: number[]) => {
      const percent = values[0];
      const paragraphIndex = Math.round(
        (percent / 100) * Math.max(totalParagraphs - 1, 0)
      );
      if (onSeek) {
        onSeek(paragraphIndex);
      } else {
        seekTo(0, paragraphIndex);
      }
    },
    [totalParagraphs, seekTo, onSeek]
  );

  const handleSpeedChange = useCallback(
    (value: string) => {
      setSpeed(parseFloat(value));
    },
    [setSpeed]
  );

  const handleSkipForward = useCallback(() => {
    if (currentParagraphIndex < totalParagraphs - 1) {
      const nextIndex = currentParagraphIndex + 1;
      if (onSeek) {
        onSeek(nextIndex);
      } else {
        skipForward();
      }
    }
  }, [currentParagraphIndex, totalParagraphs, skipForward, onSeek]);

  const handleSkipBackward = useCallback(() => {
    const prevIndex = Math.max(0, currentParagraphIndex - 1);
    if (onSeek) {
      onSeek(prevIndex);
    } else {
      skipBackward();
    }
  }, [currentParagraphIndex, skipBackward, onSeek]);

  return (
    <div className='bg-background/80 border-t shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.1)] backdrop-blur-md'>
      <div className='flex h-20 items-center gap-4 px-4'>
        {/* Left section: Playback controls */}
        <div className='flex items-center gap-1'>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant='ghost'
                size='icon'
                onClick={handleSkipBackward}
                aria-label='Skip backward'
              >
                <IconPlayerSkipBack className='size-4' />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Skip backward</TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant='default'
                size='icon'
                className='size-10 rounded-full'
                onClick={handleTogglePlay}
                disabled={isBuffering}
                aria-label={isPlaying ? 'Pause' : 'Play'}
              >
                {isBuffering ? (
                  <div className='size-5 animate-spin rounded-full border-2 border-current border-t-transparent' />
                ) : isPlaying ? (
                  <IconPlayerPauseFilled className='size-5' />
                ) : (
                  <IconPlayerPlayFilled className='size-5' />
                )}
              </Button>
            </TooltipTrigger>
            <TooltipContent>
              {isBuffering
                ? 'Loading...'
                : isPlaying
                  ? 'Pause (Space)'
                  : 'Play (Space)'}
            </TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant='ghost'
                size='icon'
                onClick={handleSkipForward}
                aria-label='Skip forward'
              >
                <IconPlayerSkipForward className='size-4' />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Skip forward</TooltipContent>
          </Tooltip>
        </div>

        {/* Center section: Progress scrubber */}
        <div className='flex flex-1 items-center gap-3'>
          <span className='text-muted-foreground w-12 text-right text-xs tabular-nums'>
            {formatTime(currentTime)}
          </span>
          <Slider
            value={[progressPercent]}
            min={0}
            max={100}
            step={totalParagraphs > 1 ? 100 / (totalParagraphs - 1) : 100}
            onValueChange={handleSliderChange}
            className='flex-1'
            aria-label='Playback progress'
          />
          <span className='text-muted-foreground w-12 text-xs tabular-nums'>
            {formatTime(duration)}
          </span>
        </div>

        {/* Right section: Speed and voice */}
        <div className='flex items-center gap-2'>
          <Select value={speed.toFixed(1)} onValueChange={handleSpeedChange}>
            <SelectTrigger size='sm' className='w-[72px]'>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {SPEED_OPTIONS.map((s) => (
                <SelectItem key={s} value={s}>
                  {s}x
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <VoiceSelector />
        </div>
      </div>
    </div>
  );
}
