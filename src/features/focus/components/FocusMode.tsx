'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';

interface FocusModeProps {
  conversationId: string;
}

const TIMER_OPTIONS = [
  { label: '5 min', value: 5 },
  { label: '15 min', value: 15 },
  { label: '25 min', value: 25 },
  { label: '45 min', value: 45 }
] as const;

export function FocusMode({ conversationId }: FocusModeProps) {
  const [isActive, setIsActive] = useState(false);
  const [timerMinutes, setTimerMinutes] = useState(25);
  const [remainingSeconds, setRemainingSeconds] = useState(0);
  const [isTimerRunning, setIsTimerRunning] = useState(false);
  const [isWhiteNoise, setIsWhiteNoise] = useState(false);
  const [content, setContent] = useState('');
  const audioContextRef = useRef<AudioContext | null>(null);
  const noiseNodeRef = useRef<AudioBufferSourceNode | null>(null);
  const gainNodeRef = useRef<GainNode | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Fetch conversation content
  useEffect(() => {
    if (!isActive) return;

    const fetchContent = async (): Promise<void> => {
      try {
        const res = await fetch(`/api/conversations/${conversationId}`);
        if (res.ok) {
          const data = (await res.json()) as {
            conversation: { extractedContent: string };
          };
          setContent(data.conversation.extractedContent);
        }
      } catch {
        // Silently handle fetch errors in focus mode
      }
    };

    void fetchContent();
  }, [isActive, conversationId]);

  // Keyboard shortcuts
  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (e.key === 'f' && !isActive && e.target === document.body) {
        e.preventDefault();
        setIsActive(true);
      }
      if (e.key === 'Escape' && isActive) {
        e.preventDefault();
        setIsActive(false);
      }
    },
    [isActive]
  );

  useEffect(() => {
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  // Timer
  useEffect(() => {
    if (!isTimerRunning) {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
      return;
    }

    timerRef.current = setInterval(() => {
      setRemainingSeconds((prev) => {
        if (prev <= 1) {
          setIsTimerRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    };
  }, [isTimerRunning]);

  // White noise via Web Audio API
  const startWhiteNoise = useCallback(() => {
    const ctx = new AudioContext();
    audioContextRef.current = ctx;

    const bufferSize = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const channelData = buffer.getChannelData(0);

    for (let i = 0; i < bufferSize; i++) {
      channelData[i] = Math.random() * 2 - 1;
    }

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;

    const gain = ctx.createGain();
    gain.gain.value = 0.1;

    source.connect(gain);
    gain.connect(ctx.destination);
    source.start();

    noiseNodeRef.current = source;
    gainNodeRef.current = gain;
  }, []);

  const stopWhiteNoise = useCallback(() => {
    if (noiseNodeRef.current) {
      noiseNodeRef.current.stop();
      noiseNodeRef.current = null;
    }
    if (audioContextRef.current) {
      void audioContextRef.current.close();
      audioContextRef.current = null;
    }
    gainNodeRef.current = null;
  }, []);

  const toggleWhiteNoise = useCallback(() => {
    if (isWhiteNoise) {
      stopWhiteNoise();
    } else {
      startWhiteNoise();
    }
    setIsWhiteNoise(!isWhiteNoise);
  }, [isWhiteNoise, startWhiteNoise, stopWhiteNoise]);

  // Cleanup on unmount or deactivate
  useEffect(() => {
    if (!isActive) {
      stopWhiteNoise();
      setIsWhiteNoise(false);
      setIsTimerRunning(false);
      setRemainingSeconds(0);
    }
  }, [isActive, stopWhiteNoise]);

  const startTimer = useCallback(() => {
    setRemainingSeconds(timerMinutes * 60);
    setIsTimerRunning(true);
  }, [timerMinutes]);

  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  if (!isActive) {
    return (
      <Button
        variant='outline'
        size='sm'
        onClick={() => setIsActive(true)}
        title='Focus Mode (F)'
      >
        Focus Mode
      </Button>
    );
  }

  return (
    <div className='bg-background fixed inset-0 z-50 flex flex-col'>
      {/* Top bar */}
      <div className='flex items-center justify-between border-b px-6 py-3'>
        <div className='flex items-center gap-4'>
          <h2 className='text-lg font-semibold'>Focus Mode</h2>

          {/* Timer */}
          <div className='flex items-center gap-2'>
            <Select
              value={String(timerMinutes)}
              onValueChange={(val) => setTimerMinutes(Number(val))}
            >
              <SelectTrigger className='w-24'>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {TIMER_OPTIONS.map((opt) => (
                  <SelectItem key={opt.value} value={String(opt.value)}>
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {isTimerRunning ? (
              <span className='font-mono text-sm'>
                {formatTime(remainingSeconds)}
              </span>
            ) : (
              <Button variant='outline' size='sm' onClick={startTimer}>
                Start Timer
              </Button>
            )}
          </div>

          {/* White noise toggle */}
          <Button
            variant={isWhiteNoise ? 'default' : 'outline'}
            size='sm'
            onClick={toggleWhiteNoise}
          >
            {isWhiteNoise ? 'Noise On' : 'White Noise'}
          </Button>
        </div>

        <Button
          variant='ghost'
          size='sm'
          onClick={() => setIsActive(false)}
          title='Close (Escape)'
        >
          Close
        </Button>
      </div>

      {/* Content area */}
      <div className='flex-1 overflow-y-auto px-6 py-8'>
        <div className='mx-auto max-w-2xl'>
          <p className='text-foreground text-lg leading-relaxed whitespace-pre-wrap'>
            {content || 'Loading content...'}
          </p>
        </div>
      </div>
    </div>
  );
}
