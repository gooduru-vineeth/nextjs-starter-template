'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import {
  ListIcon,
  BookOpenIcon,
  SparklesIcon,
  LanguagesIcon,
  XIcon
} from 'lucide-react';

type ActionType = 'key_points' | 'glossary' | 'simplification' | 'translation';

interface ActionResult {
  type: ActionType;
  response: string;
}

interface AIQuickActionsProps {
  conversationId: string;
}

interface ActionConfig {
  type: ActionType;
  label: string;
  icon: React.ReactNode;
  body: Record<string, string | Record<string, string>>;
}

const ACTIONS: ActionConfig[] = [
  {
    type: 'key_points',
    label: 'Key Points',
    icon: <ListIcon className='size-4' />,
    body: { type: 'key_points' }
  },
  {
    type: 'glossary',
    label: 'Glossary',
    icon: <BookOpenIcon className='size-4' />,
    body: { type: 'glossary' }
  },
  {
    type: 'simplification',
    label: 'Simplify',
    icon: <SparklesIcon className='size-4' />,
    body: { type: 'simplification', options: { level: 'simple' } }
  },
  {
    type: 'translation',
    label: 'Translate',
    icon: <LanguagesIcon className='size-4' />,
    body: { type: 'translation', options: { targetLanguage: 'Spanish' } }
  }
];

export function AIQuickActions({ conversationId }: AIQuickActionsProps) {
  const [loadingAction, setLoadingAction] = useState<ActionType | null>(null);
  const [result, setResult] = useState<ActionResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleAction = async (action: ActionConfig): Promise<void> => {
    if (loadingAction) return;

    setLoadingAction(action.type);
    setError(null);
    setResult(null);

    try {
      const res = await fetch(`/api/conversations/${conversationId}/ai`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(action.body)
      });

      if (!res.ok) {
        const data = (await res.json()) as { error: string };
        throw new Error(data.error || 'Request failed');
      }

      const data = (await res.json()) as {
        interaction: { type: ActionType; response: string };
      };
      setResult({
        type: data.interaction.type as ActionType,
        response: data.interaction.response
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Action failed';
      setError(message);
    } finally {
      setLoadingAction(null);
    }
  };

  return (
    <div className='flex flex-col gap-3'>
      <div className='flex flex-wrap gap-2'>
        {ACTIONS.map((action) => (
          <Button
            key={action.type}
            variant='outline'
            size='sm'
            disabled={loadingAction !== null}
            onClick={() => void handleAction(action)}
          >
            {loadingAction === action.type ? (
              <span className='size-4 animate-spin rounded-full border-2 border-current border-t-transparent' />
            ) : (
              action.icon
            )}
            {action.label}
          </Button>
        ))}
      </div>

      {loadingAction && (
        <Card>
          <CardContent className='py-4'>
            <Skeleton className='mb-2 h-4 w-full' />
            <Skeleton className='mb-2 h-4 w-3/4' />
            <Skeleton className='h-4 w-1/2' />
          </CardContent>
        </Card>
      )}

      {error && (
        <Card className='border-red-200'>
          <CardContent className='py-4 text-sm text-red-500'>
            {error}
          </CardContent>
        </Card>
      )}

      {result && (
        <Card>
          <CardHeader className='pb-2'>
            <div className='flex items-center justify-between'>
              <CardTitle className='text-sm capitalize'>
                {result.type.replace('_', ' ')}
              </CardTitle>
              <Button
                variant='ghost'
                size='icon'
                className='size-6'
                onClick={() => setResult(null)}
              >
                <XIcon className='size-3' />
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <p className='text-sm whitespace-pre-wrap'>{result.response}</p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
