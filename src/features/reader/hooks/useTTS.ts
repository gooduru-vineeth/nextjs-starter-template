'use client'

import { useCallback, useEffect, useRef } from 'react'

import { useReaderStore } from '@/store/reader-store'

export function useTTS() {
  const blocks = useReaderStore((state) => state.blocks)
  const activeBlockIndex = useReaderStore((state) => state.activeBlockIndex)
  const playbackStatus = useReaderStore((state) => state.playbackStatus)
  const playbackSpeed = useReaderStore((state) => state.playbackSpeed)
  const setPlaybackStatus = useReaderStore((state) => state.setPlaybackStatus)
  const setActiveBlockIndex = useReaderStore(
    (state) => state.setActiveBlockIndex
  )
  const setPercentage = useReaderStore((state) => state.setPercentage)

  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null)
  const isSpeakingRef = useRef(false)

  const computePercentage = useCallback(
    (blockIndex: number): number => {
      if (blocks.length === 0) return 0
      return Math.round(((blockIndex + 1) / blocks.length) * 100)
    },
    [blocks.length]
  )

  const speakBlock = useCallback(
    (index: number) => {
      if (typeof window === 'undefined' || !window.speechSynthesis) return
      if (index >= blocks.length) {
        setPlaybackStatus('idle')
        setPercentage(100)
        return
      }

      window.speechSynthesis.cancel()
      const block = blocks[index]
      const utterance = new SpeechSynthesisUtterance(block.plainText)
      utterance.rate = playbackSpeed
      utterance.lang = 'en-US'

      utterance.onend = () => {
        if (!isSpeakingRef.current) return
        const nextIndex = index + 1
        if (nextIndex < blocks.length) {
          setActiveBlockIndex(nextIndex)
          setPercentage(computePercentage(nextIndex))
          speakBlock(nextIndex)
        } else {
          setPlaybackStatus('idle')
          setPercentage(100)
          isSpeakingRef.current = false
        }
      }

      utterance.onerror = () => {
        setPlaybackStatus('idle')
        isSpeakingRef.current = false
      }

      utteranceRef.current = utterance
      window.speechSynthesis.speak(utterance)
    },
    [
      blocks,
      playbackSpeed,
      setPlaybackStatus,
      setActiveBlockIndex,
      setPercentage,
      computePercentage
    ]
  )

  const play = useCallback(() => {
    if (typeof window === 'undefined' || !window.speechSynthesis) return

    if (playbackStatus === 'paused' && window.speechSynthesis.paused) {
      window.speechSynthesis.resume()
      setPlaybackStatus('playing')
      isSpeakingRef.current = true
      return
    }

    isSpeakingRef.current = true
    setPlaybackStatus('playing')
    speakBlock(activeBlockIndex)
  }, [
    playbackStatus,
    activeBlockIndex,
    speakBlock,
    setPlaybackStatus
  ])

  const pause = useCallback(() => {
    if (typeof window === 'undefined' || !window.speechSynthesis) return
    window.speechSynthesis.pause()
    setPlaybackStatus('paused')
  }, [setPlaybackStatus])

  const stop = useCallback(() => {
    if (typeof window === 'undefined' || !window.speechSynthesis) return
    isSpeakingRef.current = false
    window.speechSynthesis.cancel()
    setPlaybackStatus('idle')
  }, [setPlaybackStatus])

  const togglePlayPause = useCallback(() => {
    if (playbackStatus === 'playing') {
      pause()
    } else {
      play()
    }
  }, [playbackStatus, play, pause])

  const skipForward = useCallback(() => {
    const nextIndex = Math.min(activeBlockIndex + 1, blocks.length - 1)
    setActiveBlockIndex(nextIndex)
    setPercentage(computePercentage(nextIndex))
    if (playbackStatus === 'playing') {
      speakBlock(nextIndex)
    }
  }, [
    activeBlockIndex,
    blocks.length,
    playbackStatus,
    setActiveBlockIndex,
    setPercentage,
    computePercentage,
    speakBlock
  ])

  const skipBackward = useCallback(() => {
    const prevIndex = Math.max(activeBlockIndex - 1, 0)
    setActiveBlockIndex(prevIndex)
    setPercentage(computePercentage(prevIndex))
    if (playbackStatus === 'playing') {
      speakBlock(prevIndex)
    }
  }, [
    activeBlockIndex,
    playbackStatus,
    setActiveBlockIndex,
    setPercentage,
    computePercentage,
    speakBlock
  ])

  const playFromBlock = useCallback(
    (index: number) => {
      setActiveBlockIndex(index)
      setPercentage(computePercentage(index))
      isSpeakingRef.current = true
      setPlaybackStatus('playing')
      speakBlock(index)
    },
    [
      setActiveBlockIndex,
      setPercentage,
      computePercentage,
      setPlaybackStatus,
      speakBlock
    ]
  )

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && window.speechSynthesis) {
        window.speechSynthesis.cancel()
      }
      isSpeakingRef.current = false
    }
  }, [])

  // Update speed on playing utterances
  useEffect(() => {
    if (playbackStatus === 'playing' && isSpeakingRef.current) {
      // Speech API doesn't support changing rate mid-utterance,
      // so we restart from current block
      speakBlock(activeBlockIndex)
    }
  }, [playbackSpeed])

  return {
    play,
    pause,
    stop,
    togglePlayPause,
    skipForward,
    skipBackward,
    playFromBlock,
    isSupported:
      typeof window !== 'undefined' && 'speechSynthesis' in window
  }
}
