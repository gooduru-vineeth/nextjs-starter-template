'use client'

import { Button } from '@/components/ui/button'
import { useReaderStore } from '@/store/reader-store'
import { IconMinus, IconPlus } from '@tabler/icons-react'

export function FontSizeSelector() {
  const fontSize = useReaderStore((state) => state.fontSize)
  const setFontSize = useReaderStore((state) => state.setFontSize)

  return (
    <div className='flex items-center gap-1'>
      <Button
        variant='ghost'
        size='icon'
        className='h-7 w-7'
        onClick={() => setFontSize(Math.max(10, fontSize - 2))}
        disabled={fontSize <= 10}
      >
        <IconMinus className='h-3 w-3' />
      </Button>
      <span className='text-muted-foreground w-8 text-center text-xs'>
        {fontSize}
      </span>
      <Button
        variant='ghost'
        size='icon'
        className='h-7 w-7'
        onClick={() => setFontSize(Math.min(32, fontSize + 2))}
        disabled={fontSize >= 32}
      >
        <IconPlus className='h-3 w-3' />
      </Button>
    </div>
  )
}
