'use client';

import { useCallback, useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle
} from '@/components/ui/card';

interface QueueItemData {
  id: string;
  conversationId: string;
  position: number;
  createdAt: string;
}

interface QueuePanelProps {
  currentConversationId?: string;
}

export function QueuePanel({ currentConversationId }: QueuePanelProps) {
  const [items, setItems] = useState<QueueItemData[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchQueue = useCallback(async (): Promise<void> => {
    try {
      setIsLoading(true);
      const res = await fetch('/api/queue');
      if (res.ok) {
        const data = (await res.json()) as { items: QueueItemData[] };
        setItems(data.items);
      }
    } catch {
      // Silently handle fetch errors
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchQueue();
  }, [fetchQueue]);

  const addCurrent = useCallback(async (): Promise<void> => {
    if (!currentConversationId) return;
    try {
      const res = await fetch('/api/queue', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ conversationId: currentConversationId })
      });
      if (res.ok) {
        void fetchQueue();
      }
    } catch {
      // Silently handle errors
    }
  }, [currentConversationId, fetchQueue]);

  const removeItem = useCallback(
    async (id: string): Promise<void> => {
      try {
        const res = await fetch(`/api/queue/${id}`, { method: 'DELETE' });
        if (res.ok) {
          void fetchQueue();
        }
      } catch {
        // Silently handle errors
      }
    },
    [fetchQueue]
  );

  const moveItem = useCallback(
    async (id: string, newPosition: number): Promise<void> => {
      try {
        const res = await fetch(`/api/queue/${id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ position: newPosition })
        });
        if (res.ok) {
          void fetchQueue();
        }
      } catch {
        // Silently handle errors
      }
    },
    [fetchQueue]
  );

  const playNext = useCallback((): void => {
    if (items.length > 0) {
      window.location.href = `/dashboard/conversations/${items[0].conversationId}`;
    }
  }, [items]);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Queue</CardTitle>
        <CardDescription>
          Your reading queue ({items.length} items)
        </CardDescription>
      </CardHeader>
      <CardContent className='space-y-3'>
        <div className='flex gap-2'>
          {currentConversationId && (
            <Button variant='outline' size='sm' onClick={addCurrent}>
              Add Current
            </Button>
          )}
          {items.length > 0 && (
            <Button variant='default' size='sm' onClick={playNext}>
              Play Next
            </Button>
          )}
        </div>

        {isLoading ? (
          <p className='text-muted-foreground text-sm'>Loading queue...</p>
        ) : items.length === 0 ? (
          <p className='text-muted-foreground text-sm'>
            Queue is empty. Add conversations to get started.
          </p>
        ) : (
          <ul className='space-y-2'>
            {items.map((item, index) => (
              <li
                key={item.id}
                className='bg-muted flex items-center justify-between rounded-md px-3 py-2'
              >
                <div className='flex items-center gap-2'>
                  <span className='text-muted-foreground text-xs font-medium'>
                    {index + 1}.
                  </span>
                  <span className='truncate text-sm'>
                    {item.conversationId.slice(0, 8)}...
                  </span>
                </div>
                <div className='flex items-center gap-1'>
                  {index > 0 && (
                    <Button
                      variant='ghost'
                      size='sm'
                      onClick={() => void moveItem(item.id, item.position - 1)}
                      title='Move up'
                    >
                      Up
                    </Button>
                  )}
                  {index < items.length - 1 && (
                    <Button
                      variant='ghost'
                      size='sm'
                      onClick={() => void moveItem(item.id, item.position + 1)}
                      title='Move down'
                    >
                      Down
                    </Button>
                  )}
                  <Button
                    variant='ghost'
                    size='sm'
                    onClick={() => void removeItem(item.id)}
                    title='Remove'
                  >
                    Remove
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
