'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { Button } from '@/components/ui/button';
import {
  BookOpenIcon,
  MessageCircleQuestionIcon,
  LanguagesIcon,
  HighlighterIcon
} from 'lucide-react';

interface MenuPosition {
  x: number;
  y: number;
}

interface TextSelectionMenuProps {
  conversationId: string;
  onHighlight?: (text: string) => void;
}

export function TextSelectionMenu({
  conversationId,
  onHighlight
}: TextSelectionMenuProps) {
  const [selectedText, setSelectedText] = useState('');
  const [position, setPosition] = useState<MenuPosition | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const hideMenu = useCallback((): void => {
    setPosition(null);
    setSelectedText('');
    setResult(null);
  }, []);

  useEffect(() => {
    const handleMouseUp = (e: MouseEvent): void => {
      // Small delay to let selection finalize
      setTimeout(() => {
        const selection = window.getSelection();
        const text = selection?.toString().trim() ?? '';

        if (text.length > 0) {
          setSelectedText(text);
          setPosition({ x: e.clientX, y: e.clientY - 10 });
          setResult(null);
        } else if (
          menuRef.current &&
          !menuRef.current.contains(e.target as Node)
        ) {
          hideMenu();
        }
      }, 10);
    };

    const handleKeyDown = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') {
        hideMenu();
      }
    };

    document.addEventListener('mouseup', handleMouseUp);
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('mouseup', handleMouseUp);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [hideMenu]);

  const performAction = async (
    type: string,
    prompt: string,
    options?: Record<string, string>
  ): Promise<void> => {
    if (isLoading) return;

    setIsLoading(true);
    setResult(null);

    try {
      const res = await fetch(`/api/conversations/${conversationId}/ai`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type, prompt, options })
      });

      if (!res.ok) {
        throw new Error('Request failed');
      }

      const data = (await res.json()) as {
        interaction: { response: string };
      };
      setResult(data.interaction.response);
    } catch {
      setResult('Failed to process request.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDefine = (): void => {
    void performAction('question', `Define: ${selectedText}`);
  };

  const handleExplain = (): void => {
    void performAction('question', `Explain: ${selectedText}`);
  };

  const handleTranslate = (): void => {
    void performAction('question', `Translate to Spanish: ${selectedText}`);
  };

  const handleHighlight = (): void => {
    if (onHighlight) {
      onHighlight(selectedText);
    }
    hideMenu();
  };

  if (!position) return null;

  const menuStyle: React.CSSProperties = {
    position: 'fixed',
    left: `${position.x}px`,
    top: `${position.y}px`,
    transform: 'translate(-50%, -100%)',
    zIndex: 50
  };

  return (
    <div ref={menuRef} style={menuStyle}>
      <div className='bg-popover text-popover-foreground flex flex-col rounded-lg border shadow-lg'>
        <div className='flex items-center gap-1 p-1'>
          <Button
            variant='ghost'
            size='sm'
            className='h-8 gap-1 px-2 text-xs'
            onClick={handleDefine}
            disabled={isLoading}
          >
            <BookOpenIcon className='size-3' />
            Define
          </Button>
          <Button
            variant='ghost'
            size='sm'
            className='h-8 gap-1 px-2 text-xs'
            onClick={handleExplain}
            disabled={isLoading}
          >
            <MessageCircleQuestionIcon className='size-3' />
            Explain
          </Button>
          <Button
            variant='ghost'
            size='sm'
            className='h-8 gap-1 px-2 text-xs'
            onClick={handleTranslate}
            disabled={isLoading}
          >
            <LanguagesIcon className='size-3' />
            Translate
          </Button>
          <Button
            variant='ghost'
            size='sm'
            className='h-8 gap-1 px-2 text-xs'
            onClick={handleHighlight}
            disabled={isLoading}
          >
            <HighlighterIcon className='size-3' />
            Highlight
          </Button>
        </div>

        {isLoading && (
          <div className='border-t px-3 py-2'>
            <div className='flex gap-1'>
              <span className='bg-muted-foreground size-1.5 animate-bounce rounded-full' />
              <span className='bg-muted-foreground size-1.5 animate-bounce rounded-full [animation-delay:0.2s]' />
              <span className='bg-muted-foreground size-1.5 animate-bounce rounded-full [animation-delay:0.4s]' />
            </div>
          </div>
        )}

        {result && (
          <div className='max-w-xs border-t px-3 py-2'>
            <p className='text-xs whitespace-pre-wrap'>{result}</p>
          </div>
        )}
      </div>
    </div>
  );
}
