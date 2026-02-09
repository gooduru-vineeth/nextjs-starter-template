'use client';

import { useEffect, useState } from 'react';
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
  IconPlayerPlay,
  IconPlayerPause,
  IconPlayerSkipForward,
  IconPlayerSkipBack
} from '@tabler/icons-react';
import { usePlaybackStore } from '@/store/playback-store';
import { useReaderStore } from '@/store/reader-store';
import { useTTSPlayback } from '../hooks/useTTSPlayback';

const SPEED_PRESETS = [
  { label: '0.5x', value: 0.5 },
  { label: '0.75x', value: 0.75 },
  { label: '1.0x', value: 1.0 },
  { label: '1.25x', value: 1.25 },
  { label: '1.5x', value: 1.5 },
  { label: '2.0x', value: 2.0 },
  { label: '2.5x', value: 2.5 },
  { label: '3.0x', value: 3.0 }
];

export function AudioControlBar() {
  const {
    initSentences,
    togglePlay,
    skipForward,
    skipBackward,
    seekToSentence
  } = useTTSPlayback();

  const isPlaying = usePlaybackStore((s) => s.isPlaying);
  const currentSentenceIndex = usePlaybackStore((s) => s.currentSentenceIndex);
  const playbackSpeed = usePlaybackStore((s) => s.playbackSpeed);
  const setPlaybackSpeed = usePlaybackStore((s) => s.setPlaybackSpeed);
  const error = usePlaybackStore((s) => s.error);

  const parsedContent = useReaderStore((s) => s.parsedContent);

  const [initialized, setInitialized] = useState(false);

  useEffect(() => {
    if (parsedContent?.sentences && !initialized) {
      initSentences(parsedContent.sentences);
      setInitialized(true);
    }
  }, [parsedContent, initSentences, initialized]);

  const totalSentences = parsedContent?.sentences.length ?? 0;
  const progress =
    totalSentences > 0
      ? ((currentSentenceIndex + 1) / totalSentences) * 100
      : 0;

  return (
    <div className='bg-background border-t px-4 py-3'>
      <div className='mx-auto flex max-w-3xl items-center gap-4'>
        <div className='flex items-center gap-1'>
          <Button
            variant='ghost'
            size='icon'
            onClick={skipBackward}
            title='Previous sentence'
          >
            <IconPlayerSkipBack className='h-4 w-4' />
          </Button>

          <Button
            variant='default'
            size='icon'
            onClick={togglePlay}
            className='h-10 w-10 rounded-full'
            title={isPlaying ? 'Pause' : 'Play'}
          >
            {isPlaying ? (
              <IconPlayerPause className='h-5 w-5' />
            ) : (
              <IconPlayerPlay className='h-5 w-5' />
            )}
          </Button>

          <Button
            variant='ghost'
            size='icon'
            onClick={skipForward}
            title='Next sentence'
          >
            <IconPlayerSkipForward className='h-4 w-4' />
          </Button>
        </div>

        <div className='flex flex-1 items-center gap-2'>
          <span className='text-muted-foreground min-w-[3rem] text-xs'>
            {currentSentenceIndex + 1}/{totalSentences}
          </span>
          <Slider
            value={[progress]}
            max={100}
            step={0.1}
            className='flex-1'
            onValueChange={([value]) => {
              if (totalSentences > 0) {
                const index = Math.floor((value / 100) * (totalSentences - 1));
                seekToSentence(index);
              }
            }}
          />
        </div>

        <Select
          value={playbackSpeed.toString()}
          onValueChange={(val) => setPlaybackSpeed(parseFloat(val))}
        >
          <SelectTrigger className='w-[80px]'>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {SPEED_PRESETS.map((preset) => (
              <SelectItem key={preset.value} value={preset.value.toString()}>
                {preset.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {error && (
        <p className='text-destructive mt-1 text-center text-xs'>{error}</p>
      )}
    </div>
  );
}
