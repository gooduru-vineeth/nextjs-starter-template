'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { renderMarkdownText } from '../utils/render-markdown';
import type { AiInteractionResponse } from '../types';

interface QAPanelProps {
  conversationId: string;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
}

export function QAPanel({ conversationId }: QAPanelProps): React.ReactNode {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [playingId, setPlayingId] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const fetchHistory = useCallback(async (): Promise<void> => {
    try {
      const response = await fetch(
        `/api/conversations/${conversationId}/ai-interactions?type=qa`
      );
      if (response.ok) {
        const data = (await response.json()) as AiInteractionResponse[];
        // Data comes in desc order, reverse for chronological
        const reversed = [...data].reverse();
        const chatMessages: ChatMessage[] = [];
        for (const interaction of reversed) {
          if (interaction.input) {
            chatMessages.push({
              id: interaction.id + '-q',
              role: 'user',
              content: interaction.input
            });
          }
          chatMessages.push({
            id: interaction.id + '-a',
            role: 'assistant',
            content: interaction.output
          });
        }
        setMessages(chatMessages);
      }
    } catch {
      // Silently fail on fetch
    }
  }, [conversationId]);

  useEffect(() => {
    void fetchHistory();
  }, [fetchHistory]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  // Cleanup audio on unmount
  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
    };
  }, []);

  const handleSend = async (): Promise<void> => {
    const question = input.trim();
    if (!question || isLoading) return;

    setInput('');
    const userMsg: ChatMessage = {
      id: 'pending-q-' + Date.now(),
      role: 'user',
      content: question
    };
    setMessages((prev) => [...prev, userMsg]);
    setIsLoading(true);

    try {
      const response = await fetch(`/api/conversations/${conversationId}/qa`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question })
      });

      if (!response.ok) {
        const errorData = (await response.json()) as { error?: string };
        throw new Error(errorData.error ?? 'Failed to get answer');
      }

      const interaction = (await response.json()) as AiInteractionResponse;
      const assistantMsg: ChatMessage = {
        id: interaction.id + '-a',
        role: 'assistant',
        content: interaction.output
      };
      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err) {
      const errorMessage =
        err instanceof Error ? err.message : 'Failed to get answer';
      setMessages((prev) => [
        ...prev,
        {
          id: 'error-' + Date.now(),
          role: 'assistant',
          content: 'Error: ' + errorMessage
        }
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const handlePlayAnswer = async (
    text: string,
    msgId: string
  ): Promise<void> => {
    if (playingId === msgId && audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
      setPlayingId(null);
      return;
    }

    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }

    setPlayingId(msgId);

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

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>): void => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void handleSend();
    }
  };

  return (
    <div className='flex h-full flex-col'>
      {/* Messages area */}
      <ScrollArea className='flex-1 p-4'>
        <div ref={scrollRef} className='flex flex-col gap-3'>
          {messages.length === 0 && !isLoading && (
            <div className='flex h-32 items-center justify-center'>
              <p className='text-muted-foreground text-center text-sm'>
                Ask a question about the document
              </p>
            </div>
          )}

          {messages.map((msg) => (
            <div
              key={msg.id}
              className={
                msg.role === 'user' ? 'flex justify-end' : 'flex justify-start'
              }
            >
              <div
                className={
                  msg.role === 'user'
                    ? 'max-w-[85%] rounded-lg bg-blue-600 px-3 py-2 text-sm text-white'
                    : 'max-w-[85%] rounded-lg border px-3 py-2'
                }
              >
                {msg.role === 'assistant' ? (
                  <div>
                    <div className='prose prose-sm dark:prose-invert max-w-none'>
                      {renderMarkdownText(msg.content)}
                    </div>
                    <div className='mt-2 flex justify-end'>
                      <Button
                        variant='ghost'
                        size='sm'
                        className='h-6 px-2 text-xs'
                        onClick={() =>
                          void handlePlayAnswer(msg.content, msg.id)
                        }
                      >
                        {playingId === msg.id ? 'Stop' : 'Play'}
                      </Button>
                    </div>
                  </div>
                ) : (
                  <span className='text-sm'>{msg.content}</span>
                )}
              </div>
            </div>
          ))}

          {isLoading && (
            <div className='flex justify-start'>
              <div className='max-w-[85%] rounded-lg border px-3 py-2'>
                <span className='flex items-center gap-2 text-sm'>
                  <span className='inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent' />
                  Thinking...
                </span>
              </div>
            </div>
          )}
        </div>
      </ScrollArea>

      {/* Input area */}
      <div className='border-t p-3'>
        <div className='flex gap-2'>
          <textarea
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder='Ask a question about the document...'
            className='border-input bg-background ring-offset-background placeholder:text-muted-foreground focus-visible:ring-ring flex-1 resize-none rounded-md border px-3 py-2 text-sm focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none'
            rows={2}
            maxLength={2000}
          />
          <Button
            onClick={() => void handleSend()}
            disabled={!input.trim() || isLoading}
            size='sm'
            className='self-end'
          >
            Send
          </Button>
        </div>
      </div>
    </div>
  );
}
