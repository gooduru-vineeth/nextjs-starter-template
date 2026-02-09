'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ReadOnlyView } from './ReadOnlyView';

interface PasswordFormProps {
  token: string;
}

interface ConversationData {
  title: string;
  extractedContent: string;
  sourceType: string;
  language: string | null;
  createdAt: string;
}

export function PasswordForm({ token }: PasswordFormProps) {
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [conversation, setConversation] = useState<ConversationData | null>(
    null
  );

  async function handleSubmit(
    e: React.FormEvent<HTMLFormElement>
  ): Promise<void> {
    e.preventDefault();
    setError(null);
    setIsLoading(true);

    try {
      const response = await fetch(`/api/shared/${token}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password })
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.error ?? 'Failed to access content');
        return;
      }

      setConversation(data.conversation);
    } catch {
      setError('An unexpected error occurred');
    } finally {
      setIsLoading(false);
    }
  }

  if (conversation) {
    return (
      <div className='min-h-screen overflow-auto'>
        <ReadOnlyView
          title={conversation.title}
          extractedContent={conversation.extractedContent}
          sourceType={conversation.sourceType}
          language={conversation.language}
          createdAt={conversation.createdAt}
        />
      </div>
    );
  }

  return (
    <div className='w-full max-w-sm space-y-6 rounded-lg border p-6'>
      <div className='text-center'>
        <h1 className='text-xl font-semibold'>Password Required</h1>
        <p className='text-muted-foreground mt-1 text-sm'>
          This shared content is password protected.
        </p>
      </div>

      <form onSubmit={handleSubmit} className='space-y-4'>
        <div className='space-y-2'>
          <Label htmlFor='password'>Password</Label>
          <Input
            id='password'
            type='password'
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder='Enter password'
            required
          />
        </div>

        {error && <p className='text-sm text-red-500'>{error}</p>}

        <Button
          type='submit'
          className='w-full'
          disabled={isLoading || !password}
        >
          {isLoading ? 'Verifying...' : 'Access Content'}
        </Button>
      </form>
    </div>
  );
}
