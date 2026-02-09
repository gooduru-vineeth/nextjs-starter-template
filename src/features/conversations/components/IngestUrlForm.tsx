'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

interface IngestUrlFormProps {
  projectId: string;
}

export function IngestUrlForm({ projectId }: IngestUrlFormProps) {
  const router = useRouter();
  const [url, setUrl] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!url.trim()) return;

    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/conversations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sourceType: 'url',
          projectId,
          url
        })
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Failed to extract content from URL');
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
        <Label htmlFor='url'>URL</Label>
        <Input
          id='url'
          type='url'
          placeholder='https://example.com/article'
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          disabled={isLoading}
          required
        />
        <p className='text-muted-foreground text-sm'>
          Paste any article, blog post, or documentation URL
        </p>
      </div>

      {error && <p className='text-destructive text-sm'>{error}</p>}

      <Button type='submit' disabled={isLoading || !url.trim()}>
        {isLoading ? 'Extracting content...' : 'Import from URL'}
      </Button>
    </form>
  );
}
