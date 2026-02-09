'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import {
  SendHorizontalIcon,
  BotIcon,
  UserIcon,
  AlertCircleIcon
} from 'lucide-react';

interface ChatMessage {
  id: string;
  type: string;
  prompt: string;
  response: string;
  createdAt: string;
}

interface AIChatPanelProps {
  conversationId: string;
}

export function AIChatPanel({ conversationId }: AIChatPanelProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isFetching, setIsFetching] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = useCallback((): void => {
    if (scrollRef.current) {
      scrollRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, []);

  useEffect(() => {
    const fetchInteractions = async (): Promise<void> => {
      try {
        const res = await fetch(`/api/conversations/${conversationId}/ai`);
        if (!res.ok) {
          throw new Error('Failed to load interactions');
        }
        const data = (await res.json()) as { interactions: ChatMessage[] };
        setMessages(data.interactions.reverse());
      } catch {
        setError('Failed to load chat history');
      } finally {
        setIsFetching(false);
      }
    };

    void fetchInteractions();
  }, [conversationId]);

  useEffect(() => {
    scrollToBottom();
  }, [messages, scrollToBottom]);

  const handleSend = async (): Promise<void> => {
    const trimmed = input.trim();
    if (!trimmed || isLoading) return;

    setInput('');
    setIsLoading(true);
    setError(null);

    try {
      const res = await fetch(`/api/conversations/${conversationId}/ai`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'question', prompt: trimmed })
      });

      if (!res.ok) {
        const data = (await res.json()) as { error: string };
        throw new Error(data.error || 'Failed to send message');
      }

      const data = (await res.json()) as { interaction: ChatMessage };
      setMessages((prev) => [...prev, data.interaction]);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Failed to send message';
      setError(message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>): void => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void handleSend();
    }
  };

  if (isFetching) {
    return (
      <div className='flex flex-col gap-3 p-4'>
        <Skeleton className='h-12 w-3/4' />
        <Skeleton className='ml-auto h-12 w-2/3' />
        <Skeleton className='h-12 w-3/4' />
      </div>
    );
  }

  return (
    <div className='flex h-full flex-col'>
      <div className='border-b px-4 py-3'>
        <h3 className='flex items-center gap-2 text-sm font-semibold'>
          <BotIcon className='size-4' />
          AI Assistant
        </h3>
      </div>

      <ScrollArea className='flex-1 p-4'>
        <div className='flex flex-col gap-4'>
          {messages.length === 0 && (
            <p className='text-muted-foreground py-8 text-center text-sm'>
              Ask a question about this content to get started.
            </p>
          )}

          {messages.map((msg) => (
            <div key={msg.id} className='flex flex-col gap-2'>
              <div className='flex items-start gap-2'>
                <UserIcon className='text-muted-foreground mt-0.5 size-4 shrink-0' />
                <div
                  className={cn(
                    'bg-muted rounded-lg px-3 py-2 text-sm',
                    'max-w-[85%]'
                  )}
                >
                  {msg.prompt}
                </div>
              </div>

              <div className='flex items-start gap-2'>
                <BotIcon className='mt-0.5 size-4 shrink-0 text-blue-500' />
                <div
                  className={cn(
                    'rounded-lg border px-3 py-2 text-sm',
                    'max-w-[85%] whitespace-pre-wrap'
                  )}
                >
                  {msg.response}
                </div>
              </div>
            </div>
          ))}

          {isLoading && (
            <div className='flex items-start gap-2'>
              <BotIcon className='mt-0.5 size-4 shrink-0 text-blue-500' />
              <div className='flex gap-1 rounded-lg border px-3 py-2'>
                <span className='bg-muted-foreground size-2 animate-bounce rounded-full' />
                <span className='bg-muted-foreground size-2 animate-bounce rounded-full [animation-delay:0.2s]' />
                <span className='bg-muted-foreground size-2 animate-bounce rounded-full [animation-delay:0.4s]' />
              </div>
            </div>
          )}

          <div ref={scrollRef} />
        </div>
      </ScrollArea>

      {error && (
        <div className='flex items-center gap-2 border-t px-4 py-2 text-sm text-red-500'>
          <AlertCircleIcon className='size-4' />
          {error}
        </div>
      )}

      <div className='border-t p-4'>
        <div className='flex gap-2'>
          <Input
            placeholder='Ask a question...'
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={isLoading}
          />
          <Button
            size='icon'
            onClick={() => void handleSend()}
            disabled={!input.trim() || isLoading}
          >
            <SendHorizontalIcon className='size-4' />
          </Button>
        </div>
      </div>
    </div>
  );
}
