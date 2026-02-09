'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { Button } from '@/components/ui/button';

interface HighlightPopoverProps {
  contentRef: React.RefObject<HTMLDivElement | null>;
  conversationId: string;
  onAnnotationChange: () => void;
}

interface PopoverState {
  visible: boolean;
  x: number;
  y: number;
  selectedText: string;
  startOffset: number;
  endOffset: number;
}

const PRESET_COLORS = [
  '#fbbf24', // yellow
  '#4ade80', // green
  '#60a5fa', // blue
  '#f472b6', // pink
  '#c084fc' // purple
];

function computeOffset(
  node: Node,
  offsetInNode: number,
  container: HTMLElement
): number {
  // Walk up to find the nearest [data-offset] ancestor
  let current: Node | null = node;
  let dataOffsetElement: HTMLElement | null = null;

  while (current && current !== container) {
    if (current instanceof HTMLElement && current.hasAttribute('data-offset')) {
      dataOffsetElement = current;
      break;
    }
    current = current.parentNode;
  }

  if (!dataOffsetElement) {
    return offsetInNode;
  }

  const baseOffset = parseInt(
    dataOffsetElement.getAttribute('data-offset') ?? '0',
    10
  );

  // Calculate the text offset within the data-offset element
  const walker = document.createTreeWalker(
    dataOffsetElement,
    NodeFilter.SHOW_TEXT,
    null
  );

  let textOffset = 0;
  let found = false;

  while (walker.nextNode()) {
    if (walker.currentNode === node) {
      textOffset += offsetInNode;
      found = true;
      break;
    }
    textOffset += (walker.currentNode.textContent ?? '').length;
  }

  if (!found) {
    textOffset = offsetInNode;
  }

  return baseOffset + textOffset;
}

export function HighlightPopover({
  contentRef,
  conversationId,
  onAnnotationChange
}: HighlightPopoverProps): React.ReactNode {
  const [popover, setPopover] = useState<PopoverState>({
    visible: false,
    x: 0,
    y: 0,
    selectedText: '',
    startOffset: 0,
    endOffset: 0
  });
  const [selectedColor, setSelectedColor] = useState('#fbbf24');
  const [showNoteInput, setShowNoteInput] = useState(false);
  const [noteText, setNoteText] = useState('');
  const [isExplaining, setIsExplaining] = useState(false);
  const [explanation, setExplanation] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const popoverRef = useRef<HTMLDivElement>(null);

  const hidePopover = useCallback((): void => {
    setPopover((prev) => ({ ...prev, visible: false }));
    setShowNoteInput(false);
    setNoteText('');
    setExplanation(null);
    setIsExplaining(false);
    setIsSaving(false);
  }, []);

  const handleMouseUp = useCallback((): void => {
    const selection = window.getSelection();
    if (!selection || selection.isCollapsed || !contentRef.current) {
      return;
    }

    const selectionText = selection.toString().trim();
    if (!selectionText) return;

    // Check if selection is within the content container
    const range = selection.getRangeAt(0);
    if (!contentRef.current.contains(range.commonAncestorContainer)) {
      return;
    }

    const startOffset = computeOffset(
      range.startContainer,
      range.startOffset,
      contentRef.current
    );
    const endOffset = computeOffset(
      range.endContainer,
      range.endOffset,
      contentRef.current
    );

    const rect = range.getBoundingClientRect();
    const containerRect = contentRef.current.getBoundingClientRect();

    setPopover({
      visible: true,
      x: rect.left - containerRect.left + rect.width / 2,
      y: rect.top - containerRect.top - 10,
      selectedText: selectionText,
      startOffset: Math.min(startOffset, endOffset),
      endOffset: Math.max(startOffset, endOffset)
    });
  }, [contentRef]);

  useEffect(() => {
    const container = contentRef.current;
    if (!container) return;

    container.addEventListener('mouseup', handleMouseUp);

    const handleClickOutside = (e: MouseEvent): void => {
      if (
        popoverRef.current &&
        !popoverRef.current.contains(e.target as Node)
      ) {
        hidePopover();
      }
    };

    document.addEventListener('mousedown', handleClickOutside);

    return () => {
      container.removeEventListener('mouseup', handleMouseUp);
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [contentRef, handleMouseUp, hidePopover]);

  const saveAnnotation = async (
    note?: string,
    requestExplain?: boolean
  ): Promise<void> => {
    setIsSaving(true);
    try {
      const response = await fetch(
        `/api/conversations/${conversationId}/annotations`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            startOffset: popover.startOffset,
            endOffset: popover.endOffset,
            selectedText: popover.selectedText,
            note: note ?? undefined,
            color: selectedColor
          })
        }
      );

      if (!response.ok) {
        return;
      }

      const annotation = (await response.json()) as { id: string };

      if (requestExplain) {
        setIsExplaining(true);
        try {
          const explainResponse = await fetch(
            `/api/annotations/${annotation.id}/explain`,
            { method: 'POST' }
          );
          if (explainResponse.ok) {
            const explainedAnnotation = (await explainResponse.json()) as {
              aiExplanation: string | null;
            };
            setExplanation(explainedAnnotation.aiExplanation);
          }
        } finally {
          setIsExplaining(false);
        }
      } else {
        hidePopover();
      }

      onAnnotationChange();
      window.getSelection()?.removeAllRanges();
    } finally {
      setIsSaving(false);
    }
  };

  const handleHighlight = (): void => {
    void saveAnnotation();
  };

  const handleAddNote = (): void => {
    if (showNoteInput) {
      void saveAnnotation(noteText.trim() || undefined);
    } else {
      setShowNoteInput(true);
    }
  };

  const handleAskAI = (): void => {
    void saveAnnotation(undefined, true);
  };

  if (!popover.visible) return null;

  return (
    <div
      ref={popoverRef}
      className='bg-popover text-popover-foreground absolute z-50 rounded-lg border p-2 shadow-lg'
      style={{
        left: popover.x,
        top: popover.y,
        transform: 'translate(-50%, -100%)'
      }}
    >
      {/* Color picker row */}
      <div className='mb-2 flex items-center justify-center gap-1'>
        {PRESET_COLORS.map((color) => (
          <button
            key={color}
            type='button'
            className='h-5 w-5 rounded-full border-2 transition-transform'
            style={{
              backgroundColor: color,
              borderColor: selectedColor === color ? '#000' : 'transparent',
              transform: selectedColor === color ? 'scale(1.2)' : 'scale(1)'
            }}
            onClick={() => setSelectedColor(color)}
            aria-label={`Select color ${color}`}
          />
        ))}
      </div>

      {/* Action buttons */}
      <div className='flex gap-1'>
        <Button
          variant='ghost'
          size='sm'
          className='h-7 px-2 text-xs'
          onClick={handleHighlight}
          disabled={isSaving}
        >
          Highlight
        </Button>
        <Button
          variant='ghost'
          size='sm'
          className='h-7 px-2 text-xs'
          onClick={handleAddNote}
          disabled={isSaving}
        >
          {showNoteInput ? 'Save Note' : 'Add Note'}
        </Button>
        <Button
          variant='ghost'
          size='sm'
          className='h-7 px-2 text-xs'
          onClick={handleAskAI}
          disabled={isSaving || isExplaining}
        >
          {isExplaining ? 'Explaining...' : 'Ask AI'}
        </Button>
      </div>

      {/* Note input */}
      {showNoteInput && (
        <div className='mt-2'>
          <textarea
            value={noteText}
            onChange={(e) => setNoteText(e.target.value)}
            placeholder='Add a note...'
            className='border-input bg-background w-full rounded-md border px-2 py-1 text-xs'
            rows={2}
            maxLength={5000}
          />
        </div>
      )}

      {/* AI Explanation result */}
      {explanation && (
        <div className='mt-2 max-w-64 rounded border p-2 text-xs'>
          <p className='mb-1 font-semibold'>AI Explanation:</p>
          <p className='text-muted-foreground'>{explanation}</p>
          <Button
            variant='ghost'
            size='sm'
            className='mt-1 h-5 px-1 text-xs'
            onClick={hidePopover}
          >
            Close
          </Button>
        </div>
      )}
    </div>
  );
}
