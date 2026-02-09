'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { ScrollArea } from '@/components/ui/scroll-area';
import type { SummaryLevel, AiInteractionResponse } from '../types';

interface SummaryPanelProps {
  conversationId: string;
}

const LEVEL_LABELS: Record<SummaryLevel, string> = {
  tldr: 'TL;DR',
  short: 'Short',
  medium: 'Medium',
  detailed: 'Detailed',
  custom: 'Custom'
};

function formatTimestamp(dateStr: string | Date): string {
  const date = new Date(dateStr);
  return date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

function renderMarkdownText(text: string): React.ReactNode {
  const lines = text.split('\n');

  return lines.map((line, i) => {
    // Headings
    if (line.startsWith('### ')) {
      return (
        <h4 key={i} className='mt-3 mb-1 text-sm font-semibold'>
          {line.slice(4)}
        </h4>
      );
    }
    if (line.startsWith('## ')) {
      return (
        <h3 key={i} className='mt-4 mb-1 font-semibold'>
          {line.slice(3)}
        </h3>
      );
    }
    if (line.startsWith('# ')) {
      return (
        <h2 key={i} className='mt-4 mb-2 text-lg font-bold'>
          {line.slice(2)}
        </h2>
      );
    }

    // Bullet points
    if (line.startsWith('- ') || line.startsWith('* ')) {
      return (
        <li key={i} className='ml-4 list-disc text-sm'>
          {renderInlineFormatting(line.slice(2))}
        </li>
      );
    }

    // Empty lines
    if (line.trim() === '') {
      return <div key={i} className='h-2' />;
    }

    // Regular paragraphs
    return (
      <p key={i} className='text-sm leading-relaxed'>
        {renderInlineFormatting(line)}
      </p>
    );
  });
}

function renderInlineFormatting(text: string): React.ReactNode {
  // Simple bold handling: **text**
  const parts = text.split(/(\*\*[^*]+\*\*)/);
  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={i} className='font-semibold'>
          {part.slice(2, -2)}
        </strong>
      );
    }
    return part;
  });
}

export function SummaryPanel({
  conversationId
}: SummaryPanelProps): React.ReactNode {
  const [level, setLevel] = useState<SummaryLevel>('tldr');
  const [customInstruction, setCustomInstruction] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [currentSummary, setCurrentSummary] = useState<string | null>(null);
  const [previousSummaries, setPreviousSummaries] = useState<
    AiInteractionResponse[]
  >([]);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [playingId, setPlayingId] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const fetchSummaries = useCallback(async (): Promise<void> => {
    try {
      const response = await fetch(
        `/api/conversations/${conversationId}/ai-interactions?type=summary`
      );
      if (response.ok) {
        const data = (await response.json()) as AiInteractionResponse[];
        setPreviousSummaries(data);
      }
    } catch {
      // Silently fail on fetch — non-critical
    }
  }, [conversationId]);

  useEffect(() => {
    void fetchSummaries();
  }, [fetchSummaries]);

  const handleGenerate = async (): Promise<void> => {
    if (level === 'custom' && !customInstruction.trim()) {
      setError('Please provide instructions for the custom summary.');
      return;
    }

    setIsGenerating(true);
    setError(null);
    setCurrentSummary(null);

    try {
      const body: Record<string, string> = { level };
      if (level === 'custom') {
        body.customInstruction = customInstruction.trim();
      }

      const response = await fetch(
        `/api/conversations/${conversationId}/summarize`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body)
        }
      );

      if (!response.ok) {
        const errorData = (await response.json()) as { error?: string };
        throw new Error(errorData.error ?? 'Failed to generate summary');
      }

      const interaction = (await response.json()) as AiInteractionResponse;
      setCurrentSummary(interaction.output);

      // Refresh the history list
      void fetchSummaries();
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Failed to generate summary';
      setError(message);
    } finally {
      setIsGenerating(false);
    }
  };

  const handlePlaySummary = async (text: string, id: string): Promise<void> => {
    // If already playing this one, stop it
    if (playingId === id && audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
      setPlayingId(null);
      return;
    }

    // Stop any currently playing audio
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }

    setPlayingId(id);

    try {
      const response = await fetch('/api/tts/synthesize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: text.slice(0, 4096) })
      });

      if (!response.ok) {
        setPlayingId(null);
        return;
      }

      const audioBlob = await response.blob();
      const audioUrl = URL.createObjectURL(audioBlob);
      const audio = new Audio(audioUrl);
      audioRef.current = audio;

      audio.addEventListener('ended', () => {
        setPlayingId(null);
        audioRef.current = null;
        URL.revokeObjectURL(audioUrl);
      });

      await audio.play();
    } catch {
      setPlayingId(null);
    }
  };

  // Cleanup audio on unmount
  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
    };
  }, []);

  return (
    <ScrollArea className='h-full'>
      <div className='flex flex-col gap-4 p-4'>
        {/* Level Selector */}
        <div>
          <Label className='mb-2 text-sm font-medium'>Summary Level</Label>
          <RadioGroup
            value={level}
            onValueChange={(val) => setLevel(val as SummaryLevel)}
            className='mt-2 grid grid-cols-2 gap-2'
          >
            {(Object.entries(LEVEL_LABELS) as [SummaryLevel, string][]).map(
              ([value, label]) => (
                <div key={value} className='flex items-center gap-2'>
                  <RadioGroupItem value={value} id={`level-${value}`} />
                  <Label
                    htmlFor={`level-${value}`}
                    className='cursor-pointer text-sm font-normal'
                  >
                    {label}
                  </Label>
                </div>
              )
            )}
          </RadioGroup>
        </div>

        {/* Custom Instruction Textarea */}
        {level === 'custom' && (
          <div>
            <Label htmlFor='custom-instruction' className='mb-1 text-sm'>
              Custom Instructions
            </Label>
            <Textarea
              id='custom-instruction'
              placeholder='e.g., "Summarize focusing on the technical aspects" or "Create a bullet-point outline"'
              value={customInstruction}
              onChange={(e) => setCustomInstruction(e.target.value)}
              className='mt-1 min-h-20'
              maxLength={1000}
            />
          </div>
        )}

        {/* Generate Button */}
        <Button
          onClick={() => void handleGenerate()}
          disabled={isGenerating}
          className='w-full'
        >
          {isGenerating ? (
            <span className='flex items-center gap-2'>
              <span className='inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent' />
              Generating...
            </span>
          ) : (
            'Generate Summary'
          )}
        </Button>

        {/* Error */}
        {error && (
          <div className='rounded-md bg-red-50 p-3 text-sm text-red-600 dark:bg-red-950 dark:text-red-400'>
            {error}
          </div>
        )}

        {/* Current Summary Display */}
        {currentSummary && (
          <div className='rounded-md border p-3'>
            <div className='mb-2 flex items-center justify-between'>
              <Badge variant='secondary'>{LEVEL_LABELS[level]}</Badge>
              <Button
                variant='outline'
                size='sm'
                onClick={() =>
                  void handlePlaySummary(currentSummary, 'current')
                }
              >
                {playingId === 'current' ? 'Stop' : 'Play'}
              </Button>
            </div>
            <div className='prose prose-sm dark:prose-invert max-w-none'>
              {renderMarkdownText(currentSummary)}
            </div>
          </div>
        )}

        {/* Previous Summaries */}
        {previousSummaries.length > 0 && (
          <div>
            <h4 className='mb-2 text-sm font-medium'>Previous Summaries</h4>
            <div className='flex flex-col gap-2'>
              {previousSummaries.map((summary) => {
                const isExpanded = expandedId === summary.id;
                const metadata = summary.metadata as Record<
                  string,
                  string
                > | null;
                const summaryLevel =
                  (metadata?.level as SummaryLevel) ?? 'short';

                return (
                  <div key={summary.id} className='rounded-md border p-3'>
                    <div className='flex items-center justify-between gap-2'>
                      <div className='flex items-center gap-2'>
                        <Badge variant='outline' className='text-xs'>
                          {LEVEL_LABELS[summaryLevel] ?? summaryLevel}
                        </Badge>
                        <span className='text-muted-foreground text-xs'>
                          {formatTimestamp(summary.createdAt)}
                        </span>
                      </div>
                      <Button
                        variant='ghost'
                        size='sm'
                        onClick={() =>
                          void handlePlaySummary(summary.output, summary.id)
                        }
                        className='h-7 px-2 text-xs'
                      >
                        {playingId === summary.id ? 'Stop' : 'Play'}
                      </Button>
                    </div>

                    <button
                      onClick={() =>
                        setExpandedId(isExpanded ? null : summary.id)
                      }
                      className='mt-1 w-full cursor-pointer text-left'
                      type='button'
                    >
                      {isExpanded ? (
                        <div className='prose prose-sm dark:prose-invert max-w-none'>
                          {renderMarkdownText(summary.output)}
                        </div>
                      ) : (
                        <p className='text-muted-foreground truncate text-sm'>
                          {summary.output.slice(0, 100)}
                          {summary.output.length > 100 ? '...' : ''}
                        </p>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </ScrollArea>
  );
}
