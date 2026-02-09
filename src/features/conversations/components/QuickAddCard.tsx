'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';

export function QuickAddCard() {
  const [url, setUrl] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!url.trim()) return;

    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/conversations/quick-add', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: url.trim() })
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error ?? 'Failed to add content');
      }

      const data = await response.json();
      router.push(`/dashboard/conversations/${data.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong');
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <Card>
      <CardContent className='pt-6'>
        <form onSubmit={handleSubmit} className='flex gap-2'>
          <Input
            placeholder='Paste a URL to start listening...'
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            type='url'
            disabled={isLoading}
            className='flex-1'
          />
          <Button type='submit' disabled={isLoading || !url.trim()}>
            {isLoading ? 'Adding...' : 'Add'}
          </Button>
        </form>
        {error && <p className='text-destructive mt-2 text-sm'>{error}</p>}
      </CardContent>
    </Card>
  );
}
