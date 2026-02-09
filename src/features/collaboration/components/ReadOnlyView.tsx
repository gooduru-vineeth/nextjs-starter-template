'use client';

import { Badge } from '@/components/ui/badge';

interface ReadOnlyViewProps {
  title: string;
  extractedContent: string;
  sourceType: string;
  language: string | null;
  createdAt: string;
}

export function ReadOnlyView({
  title,
  extractedContent,
  sourceType,
  language,
  createdAt
}: ReadOnlyViewProps) {
  const formattedDate = new Date(createdAt).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });

  return (
    <div className='mx-auto max-w-3xl px-6 py-12'>
      <header className='mb-8 border-b pb-6'>
        <h1 className='mb-3 text-3xl font-bold tracking-tight'>{title}</h1>
        <div className='flex items-center gap-3'>
          <Badge variant='secondary'>{sourceType}</Badge>
          {language && <Badge variant='outline'>{language}</Badge>}
          <span className='text-muted-foreground text-sm'>{formattedDate}</span>
        </div>
      </header>

      <article className='prose dark:prose-invert max-w-none'>
        <div className='leading-relaxed whitespace-pre-wrap'>
          {extractedContent}
        </div>
      </article>

      <footer className='text-muted-foreground mt-12 border-t pt-6 text-center text-sm'>
        Shared via ReadAloud AI
      </footer>
    </div>
  );
}
