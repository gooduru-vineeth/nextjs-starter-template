'use client'

import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { Slider } from '@/components/ui/slider'
import { useReaderStore } from '@/store/reader-store'
import {
  IconPlayerPause,
  IconPlayerPlay,
  IconPlayerSkipBack,
  IconPlayerSkipForward,
  IconPlayerStop
} from '@tabler/icons-react'

import { useTTS } from '../hooks/useTTS'

export function PlaybackBar() {
  const playbackStatus = useReaderStore((state) => state.playbackStatus)
  const playbackSpeed = useReaderStore((state) => state.playbackSpeed)
  const percentage = useReaderStore((state) => state.percentage)
  const setPlaybackSpeed = useReaderStore((state) => state.setPlaybackSpeed)
  const { togglePlayPause, stop, skipForward, skipBackward } = useTTS()

  const speeds = [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2]

  return (
    <div className='bg-background/95 supports-[backdrop-filter]:bg-background/60 fixed right-0 bottom-0 left-0 z-50 border-t backdrop-blur'>
      <div className='mx-auto flex max-w-4xl items-center gap-3 px-4 py-3'>
        <div className='flex items-center gap-1'>
          <Button
            variant='ghost'
            size='icon'
            className='h-8 w-8'
            onClick={skipBackward}
          >
            <IconPlayerSkipBack className='h-4 w-4' />
          </Button>
          <Button
            variant='default'
            size='icon'
            className='h-10 w-10 rounded-full'
            onClick={togglePlayPause}
          >
            {playbackStatus === 'playing' ? (
              <IconPlayerPause className='h-5 w-5' />
            ) : (
              <IconPlayerPlay className='h-5 w-5' />
            )}
          </Button>
          <Button
            variant='ghost'
            size='icon'
            className='h-8 w-8'
            onClick={skipForward}
          >
            <IconPlayerSkipForward className='h-4 w-4' />
          </Button>
          {playbackStatus !== 'idle' && (
            <Button
              variant='ghost'
              size='icon'
              className='h-8 w-8'
              onClick={stop}
            >
              <IconPlayerStop className='h-4 w-4' />
            </Button>
          )}
        </div>

        <div className='flex min-w-0 flex-1 items-center gap-3'>
          <Progress value={percentage} className='h-2 flex-1' />
          <span className='text-muted-foreground w-10 shrink-0 text-right text-xs'>
            {Math.round(percentage)}%
          </span>
        </div>

        <div className='flex items-center gap-2'>
          <span className='text-muted-foreground text-xs'>Speed:</span>
          <div className='w-24'>
            <Slider
              value={[playbackSpeed]}
              min={0.5}
              max={2}
              step={0.25}
              onValueChange={([value]) => setPlaybackSpeed(value)}
            />
          </div>
          <span className='w-10 text-xs font-medium'>{playbackSpeed}x</span>
        </div>
      </div>
    </div>
  )
}
