'use client'

import { useCallback, useEffect, useRef } from 'react'

import { useReaderStore } from '@/store/reader-store'

export function useProgressSync(conversationId: string) {
  const blocks = useReaderStore((state) => state.blocks)
  const activeBlockIndex = useReaderStore((state) => state.activeBlockIndex)
  const percentage = useReaderStore((state) => state.percentage)
  const playbackSpeed = useReaderStore((state) => state.playbackSpeed)
  const setActiveBlockIndex = useReaderStore(
    (state) => state.setActiveBlockIndex
  )
  const setPercentage = useReaderStore((state) => state.setPercentage)
  const setPlaybackSpeed = useReaderStore((state) => state.setPlaybackSpeed)
  const setProgressLoaded = useReaderStore(
    (state) => state.setProgressLoaded
  )

  const saveTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const saveProgress = useCallback(async (): Promise<void> => {
    const blockId = blocks[activeBlockIndex]?.id
    if (!blockId) return

    try {
      await fetch(`/api/conversations/${conversationId}/progress`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          blockId,
          percentage,
          playbackSpeed,
          isComplete: percentage >= 100
        })
      })
    } catch {
      // Silently fail - progress will be re-synced next time
    }
  }, [conversationId, blocks, activeBlockIndex, percentage, playbackSpeed])

  // Debounced auto-save on progress change
  useEffect(() => {
    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current)
    }
    saveTimeoutRef.current = setTimeout(saveProgress, 3000)

    return () => {
      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current)
      }
    }
  }, [activeBlockIndex, percentage, saveProgress])

  // Save on unmount
  useEffect(() => {
    return () => {
      saveProgress()
    }
  }, [saveProgress])

  // Load initial progress
  const loadProgress = useCallback(async (): Promise<void> => {
    try {
      const response = await fetch(
        `/api/conversations/${conversationId}/progress`
      )
      if (!response.ok) return

      const data = await response.json()
      if (data.progress) {
        if (data.progress.blockId && blocks.length > 0) {
          const blockIndex = blocks.findIndex(
            (b) => b.id === data.progress.blockId
          )
          if (blockIndex >= 0) {
            setActiveBlockIndex(blockIndex)
          }
        }
        if (data.progress.percentage != null) {
          setPercentage(data.progress.percentage)
        }
        if (data.progress.playbackSpeed != null) {
          setPlaybackSpeed(data.progress.playbackSpeed)
        }
      }
    } finally {
      setProgressLoaded(true)
    }
  }, [
    conversationId,
    blocks,
    setActiveBlockIndex,
    setPercentage,
    setPlaybackSpeed,
    setProgressLoaded
  ])

  return { loadProgress, saveProgress }
}
