'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

interface IngestTextFormProps {
  projectId: string;
}

export function IngestTextForm({ projectId }: IngestTextFormProps) {
  const router = useRouter();
  const [text, setText] = useState('');
  const [title, setTitle] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;

    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/conversations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sourceType: 'paste',
          projectId,
          text,
          title: title || undefined
        })
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Failed to create conversation');
      }

      const conversation = await response.json();
      router.push(`/dashboard/conversations/${conversation.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className='space-y-4'>
      <div className='space-y-2'>
        <Label htmlFor='title'>Title (optional)</Label>
        <Input
          id='title'
          placeholder='Give your content a title...'
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          disabled={isLoading}
        />
      </div>

      <div className='space-y-2'>
        <Label htmlFor='content'>Content</Label>
        <Textarea
          id='content'
          placeholder='Paste your text here...'
          value={text}
          onChange={(e) => setText(e.target.value)}
          disabled={isLoading}
          className='min-h-[200px]'
          required
        />
      </div>

      {error && <p className='text-destructive text-sm'>{error}</p>}

      <Button type='submit' disabled={isLoading || !text.trim()}>
        {isLoading ? 'Creating...' : 'Create Conversation'}
      </Button>
    </form>
  );
}
