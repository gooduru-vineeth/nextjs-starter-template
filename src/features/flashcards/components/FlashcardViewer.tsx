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

interface FlashcardData {
  id: string;
  front: string;
  back: string;
  createdAt: string;
}

interface FlashcardViewerProps {
  conversationId: string;
}

export function FlashcardViewer({ conversationId }: FlashcardViewerProps) {
  const [cards, setCards] = useState<FlashcardData[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isGenerating, setIsGenerating] = useState(false);

  const fetchCards = useCallback(async (): Promise<void> => {
    try {
      setIsLoading(true);
      const res = await fetch(
        `/api/conversations/${conversationId}/flashcards`
      );
      if (res.ok) {
        const data = (await res.json()) as { flashcards: FlashcardData[] };
        setCards(data.flashcards);
        setCurrentIndex(0);
        setIsFlipped(false);
      }
    } catch {
      // Silently handle errors
    } finally {
      setIsLoading(false);
    }
  }, [conversationId]);

  useEffect(() => {
    void fetchCards();
  }, [fetchCards]);

  const generate = useCallback(async (): Promise<void> => {
    try {
      setIsGenerating(true);
      const res = await fetch(
        `/api/conversations/${conversationId}/flashcards`,
        { method: 'POST' }
      );
      if (res.ok) {
        const data = (await res.json()) as { flashcards: FlashcardData[] };
        setCards(data.flashcards);
        setCurrentIndex(0);
        setIsFlipped(false);
      }
    } catch {
      // Silently handle errors
    } finally {
      setIsGenerating(false);
    }
  }, [conversationId]);

  const exportCards = useCallback(
    async (format: 'csv' | 'json'): Promise<void> => {
      try {
        const res = await fetch(
          `/api/conversations/${conversationId}/flashcards/export?format=${format}`
        );
        if (res.ok) {
          const blob = await res.blob();
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = `flashcards.${format}`;
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          URL.revokeObjectURL(url);
        }
      } catch {
        // Silently handle errors
      }
    },
    [conversationId]
  );

  const goNext = useCallback(() => {
    if (currentIndex < cards.length - 1) {
      setCurrentIndex((prev) => prev + 1);
      setIsFlipped(false);
    }
  }, [currentIndex, cards.length]);

  const goPrev = useCallback(() => {
    if (currentIndex > 0) {
      setCurrentIndex((prev) => prev - 1);
      setIsFlipped(false);
    }
  }, [currentIndex]);

  const currentCard = cards[currentIndex];

  return (
    <Card>
      <CardHeader>
        <CardTitle>Flashcards</CardTitle>
        <CardDescription>
          {cards.length > 0
            ? `Card ${currentIndex + 1} of ${cards.length}`
            : 'Generate flashcards from this content'}
        </CardDescription>
      </CardHeader>
      <CardContent className='space-y-4'>
        {/* Controls */}
        <div className='flex flex-wrap gap-2'>
          <Button
            variant='outline'
            size='sm'
            onClick={generate}
            disabled={isGenerating}
          >
            {isGenerating ? 'Generating...' : 'Generate'}
          </Button>
          {cards.length > 0 && (
            <>
              <Button
                variant='outline'
                size='sm'
                onClick={() => void exportCards('csv')}
              >
                Export CSV
              </Button>
              <Button
                variant='outline'
                size='sm'
                onClick={() => void exportCards('json')}
              >
                Export JSON
              </Button>
            </>
          )}
        </div>

        {/* Card display */}
        {isLoading ? (
          <p className='text-muted-foreground text-sm'>Loading flashcards...</p>
        ) : cards.length === 0 ? (
          <p className='text-muted-foreground text-sm'>
            No flashcards yet. Click Generate to create them.
          </p>
        ) : currentCard ? (
          <>
            <div
              className='perspective-1000 cursor-pointer'
              onClick={() => setIsFlipped(!isFlipped)}
              role='button'
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setIsFlipped(!isFlipped);
                }
              }}
            >
              <div
                className={`relative min-h-48 transition-transform duration-500 ${
                  isFlipped ? '[transform:rotateY(180deg)]' : ''
                }`}
                style={{ transformStyle: 'preserve-3d' }}
              >
                {/* Front */}
                <div
                  className='bg-muted absolute inset-0 flex items-center justify-center rounded-lg p-6 backface-hidden'
                  style={{ backfaceVisibility: 'hidden' }}
                >
                  <p className='text-center text-lg'>{currentCard.front}</p>
                </div>
                {/* Back */}
                <div
                  className='bg-muted absolute inset-0 flex [transform:rotateY(180deg)] items-center justify-center rounded-lg p-6'
                  style={{ backfaceVisibility: 'hidden' }}
                >
                  <p className='text-center text-lg'>{currentCard.back}</p>
                </div>
              </div>
            </div>
            <p className='text-muted-foreground text-center text-xs'>
              Click card to flip
            </p>

            {/* Navigation */}
            <div className='flex items-center justify-between'>
              <Button
                variant='outline'
                size='sm'
                onClick={goPrev}
                disabled={currentIndex === 0}
              >
                Previous
              </Button>
              <span className='text-muted-foreground text-sm'>
                {currentIndex + 1} / {cards.length}
              </span>
              <Button
                variant='outline'
                size='sm'
                onClick={goNext}
                disabled={currentIndex === cards.length - 1}
              >
                Next
              </Button>
            </div>
          </>
        ) : null}
      </CardContent>
    </Card>
  );
}
