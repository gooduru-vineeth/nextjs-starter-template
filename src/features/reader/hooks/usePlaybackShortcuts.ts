'use client'

import { useEffect } from 'react'

import { useReaderStore } from '@/store/reader-store'

import { useTTS } from './useTTS'

export function usePlaybackShortcuts() {
  const { togglePlayPause, skipForward, skipBackward } = useTTS()
  const playbackSpeed = useReaderStore((state) => state.playbackSpeed)
  const setPlaybackSpeed = useReaderStore((state) => state.setPlaybackSpeed)
  const fontSize = useReaderStore((state) => state.fontSize)
  const setFontSize = useReaderStore((state) => state.setFontSize)

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent): void => {
      // Don't handle shortcuts when typing in inputs
      const target = e.target as HTMLElement
      if (
        target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.isContentEditable
      ) {
        return
      }

      switch (e.key) {
        case ' ':
          e.preventDefault()
          togglePlayPause()
          break
        case 'ArrowRight':
          e.preventDefault()
          skipForward()
          break
        case 'ArrowLeft':
          e.preventDefault()
          skipBackward()
          break
        case 'ArrowUp':
          e.preventDefault()
          setPlaybackSpeed(Math.min(playbackSpeed + 0.25, 4))
          break
        case 'ArrowDown':
          e.preventDefault()
          setPlaybackSpeed(Math.max(playbackSpeed - 0.25, 0.25))
          break
        case '+':
        case '=':
          e.preventDefault()
          setFontSize(Math.min(fontSize + 2, 32))
          break
        case '-':
          e.preventDefault()
          setFontSize(Math.max(fontSize - 2, 10))
          break
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [
    togglePlayPause,
    skipForward,
    skipBackward,
    playbackSpeed,
    setPlaybackSpeed,
    fontSize,
    setFontSize
  ])
}
