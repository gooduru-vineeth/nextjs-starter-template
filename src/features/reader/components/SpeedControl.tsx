'use client'

import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { useReaderStore } from '@/store/reader-store'

const SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2, 2.5, 3]

export function SpeedControl() {
  const playbackSpeed = useReaderStore((state) => state.playbackSpeed)
  const setPlaybackSpeed = useReaderStore((state) => state.setPlaybackSpeed)

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant='outline' size='sm'>
          {playbackSpeed}x
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align='end'>
        {SPEEDS.map((speed) => (
          <DropdownMenuItem
            key={speed}
            onClick={() => setPlaybackSpeed(speed)}
            className={speed === playbackSpeed ? 'bg-accent' : ''}
          >
            {speed}x
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
