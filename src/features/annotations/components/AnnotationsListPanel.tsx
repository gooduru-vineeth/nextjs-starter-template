'use client';

import { useState, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';

interface AnnotationData {
  id: string;
  conversationId: string;
  userId: string;
  startOffset: number;
  endOffset: number;
  selectedText: string;
  note: string | null;
  aiExplanation: string | null;
  color: string | null;
  createdAt: string;
}

interface AnnotationsListPanelProps {
  conversationId: string;
  refreshKey?: number;
}

export function AnnotationsListPanel({
  conversationId,
  refreshKey
}: AnnotationsListPanelProps): React.ReactNode {
  const [annotations, setAnnotations] = useState<AnnotationData[]>([]);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [explainingId, setExplainingId] = useState<string | null>(null);

  const fetchAnnotations = useCallback(async (): Promise<void> => {
    try {
      const response = await fetch(
        `/api/conversations/${conversationId}/annotations`
      );
      if (response.ok) {
        const data = (await response.json()) as AnnotationData[];
        setAnnotations(data);
      }
    } catch {
      // Silently fail
    }
  }, [conversationId]);

  useEffect(() => {
    void fetchAnnotations();
  }, [fetchAnnotations, refreshKey]);

  const handleDelete = async (id: string): Promise<void> => {
    try {
      const response = await fetch(`/api/annotations/${id}`, {
        method: 'DELETE'
      });
      if (response.ok) {
        setAnnotations((prev) => prev.filter((a) => a.id !== id));
      }
    } catch {
      // Silently fail
    }
  };

  const handleExplain = async (id: string): Promise<void> => {
    setExplainingId(id);
    try {
      const response = await fetch(`/api/annotations/${id}/explain`, {
        method: 'POST'
      });
      if (response.ok) {
        const updated = (await response.json()) as AnnotationData;
        setAnnotations((prev) => prev.map((a) => (a.id === id ? updated : a)));
      }
    } catch {
      // Silently fail
    } finally {
      setExplainingId(null);
    }
  };

  const handleScrollTo = (startOffset: number): void => {
    const element = document.querySelector(`[data-offset="${startOffset}"]`);
    if (!element) {
      // Try to find the nearest element with data-offset
      const allElements = document.querySelectorAll('[data-offset]');
      let closest: Element | null = null;
      let closestDistance = Infinity;

      allElements.forEach((el) => {
        const offset = parseInt(el.getAttribute('data-offset') ?? '0', 10);
        const distance = Math.abs(offset - startOffset);
        if (distance < closestDistance) {
          closestDistance = distance;
          closest = el;
        }
      });

      if (closest) {
        (closest as HTMLElement).scrollIntoView({
          behavior: 'smooth',
          block: 'center'
        });
      }
      return;
    }

    element.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  if (annotations.length === 0) {
    return (
      <div className='flex h-full items-center justify-center'>
        <p className='text-muted-foreground px-4 text-center text-sm'>
          Select text in the document to add highlights and notes
        </p>
      </div>
    );
  }

  return (
    <ScrollArea className='h-full'>
      <div className='flex flex-col gap-2 p-4'>
        <h4 className='mb-1 text-sm font-medium'>
          {annotations.length} Annotation{annotations.length !== 1 ? 's' : ''}
        </h4>

        {annotations.map((annotation) => {
          const isExpanded = expandedId === annotation.id;
          const truncatedText =
            annotation.selectedText.length > 50
              ? annotation.selectedText.slice(0, 50) + '...'
              : annotation.selectedText;

          return (
            <div key={annotation.id} className='rounded-md border p-3'>
              {/* Header row */}
              <div className='flex items-start gap-2'>
                <span
                  className='mt-1 inline-block h-3 w-3 flex-shrink-0 rounded-full'
                  style={{
                    backgroundColor: annotation.color ?? '#fbbf24'
                  }}
                />
                <button
                  type='button'
                  className='min-w-0 flex-1 cursor-pointer text-left'
                  onClick={() => handleScrollTo(annotation.startOffset)}
                >
                  <p className='text-sm font-medium'>
                    &ldquo;{truncatedText}&rdquo;
                  </p>
                </button>
                <Button
                  variant='ghost'
                  size='sm'
                  className='text-muted-foreground h-6 w-6 flex-shrink-0 p-0 text-xs'
                  onClick={() => void handleDelete(annotation.id)}
                  aria-label='Delete annotation'
                >
                  x
                </Button>
              </div>

              {/* Note */}
              {annotation.note && (
                <p className='text-muted-foreground mt-1 pl-5 text-xs'>
                  {annotation.note}
                </p>
              )}

              {/* AI Explanation */}
              {annotation.aiExplanation && (
                <div className='mt-2 pl-5'>
                  <button
                    type='button'
                    className='cursor-pointer text-xs font-medium text-blue-600 dark:text-blue-400'
                    onClick={() =>
                      setExpandedId(isExpanded ? null : annotation.id)
                    }
                  >
                    {isExpanded ? 'Hide explanation' : 'Show AI explanation'}
                  </button>
                  {isExpanded && (
                    <p className='text-muted-foreground mt-1 text-xs'>
                      {annotation.aiExplanation}
                    </p>
                  )}
                </div>
              )}

              {/* Explain button if no explanation yet */}
              {!annotation.aiExplanation && (
                <div className='mt-2 pl-5'>
                  <Button
                    variant='ghost'
                    size='sm'
                    className='h-6 px-2 text-xs'
                    onClick={() => void handleExplain(annotation.id)}
                    disabled={explainingId === annotation.id}
                  >
                    {explainingId === annotation.id
                      ? 'Explaining...'
                      : 'Explain with AI'}
                  </Button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </ScrollArea>
  );
}
