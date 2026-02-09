'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { ChevronDownIcon, ChevronUpIcon, ListIcon } from 'lucide-react';

interface KeyPointsListProps {
  conversationId: string;
  initialCollapsed?: boolean;
  maxVisible?: number;
}

export function KeyPointsList({
  conversationId,
  initialCollapsed = false,
  maxVisible = 3
}: KeyPointsListProps) {
  const [keyPoints, setKeyPoints] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isFetched, setIsFetched] = useState(false);
  const [isExpanded, setIsExpanded] = useState(!initialCollapsed);
  const [error, setError] = useState<string | null>(null);

  const fetchKeyPoints = async (): Promise<void> => {
    setIsLoading(true);
    setError(null);

    try {
      const res = await fetch(
        `/api/conversations/${conversationId}/ai?type=key_points`
      );

      if (!res.ok) {
        throw new Error('Failed to load key points');
      }

      const data = (await res.json()) as {
        interactions: Array<{ response: string }>;
      };

      if (data.interactions.length > 0) {
        const latest = data.interactions[0];
        const points = latest.response
          .split('\n')
          .filter((line: string) => line.trim().length > 0)
          .map((line: string) => line.replace(/^\d+\.\s*/, '').trim());
        setKeyPoints(points);
      }
    } catch {
      setError('Failed to load key points');
    } finally {
      setIsLoading(false);
      setIsFetched(true);
    }
  };

  const generateKeyPoints = async (): Promise<void> => {
    setIsLoading(true);
    setError(null);

    try {
      const res = await fetch(`/api/conversations/${conversationId}/ai`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'key_points' })
      });

      if (!res.ok) {
        throw new Error('Failed to generate key points');
      }

      const data = (await res.json()) as {
        interaction: { response: string };
      };
      const points = data.interaction.response
        .split('\n')
        .filter((line: string) => line.trim().length > 0)
        .map((line: string) => line.replace(/^\d+\.\s*/, '').trim());
      setKeyPoints(points);
    } catch {
      setError('Failed to generate key points');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void fetchKeyPoints();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [conversationId]);

  const visiblePoints = isExpanded ? keyPoints : keyPoints.slice(0, maxVisible);
  const hasMore = keyPoints.length > maxVisible;

  return (
    <Card>
      <CardHeader className='pb-2'>
        <CardTitle className='flex items-center gap-2 text-sm'>
          <ListIcon className='size-4' />
          Key Points
        </CardTitle>
      </CardHeader>
      <CardContent>
        {isLoading && (
          <div className='flex flex-col gap-2'>
            <Skeleton className='h-4 w-full' />
            <Skeleton className='h-4 w-5/6' />
            <Skeleton className='h-4 w-4/6' />
          </div>
        )}

        {error && <p className='text-sm text-red-500'>{error}</p>}

        {!isLoading && isFetched && keyPoints.length === 0 && (
          <div className='flex flex-col items-center gap-2 py-4'>
            <p className='text-muted-foreground text-sm'>
              No key points generated yet.
            </p>
            <Button
              variant='outline'
              size='sm'
              onClick={() => void generateKeyPoints()}
            >
              Generate Key Points
            </Button>
          </div>
        )}

        {!isLoading && keyPoints.length > 0 && (
          <div className='flex flex-col gap-1'>
            <ul className='flex flex-col gap-1.5'>
              {visiblePoints.map((point, index) => (
                <li
                  key={index}
                  className='before:text-muted-foreground flex items-start gap-2 text-sm before:content-["\2022"]'
                >
                  <span>{point}</span>
                </li>
              ))}
            </ul>

            {hasMore && (
              <Button
                variant='ghost'
                size='sm'
                className='mt-1 self-start'
                onClick={() => setIsExpanded(!isExpanded)}
              >
                {isExpanded ? (
                  <>
                    <ChevronUpIcon className='size-4' />
                    Show less
                  </>
                ) : (
                  <>
                    <ChevronDownIcon className='size-4' />
                    Show {keyPoints.length - maxVisible} more
                  </>
                )}
              </Button>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
