'use client';

import { useState, useEffect, useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Skeleton } from '@/components/ui/skeleton';
import { BookOpenIcon, SearchIcon } from 'lucide-react';

interface GlossaryEntry {
  term: string;
  definition: string;
}

interface GlossaryViewProps {
  conversationId: string;
}

function parseGlossaryEntries(response: string): GlossaryEntry[] {
  return response
    .split('\n')
    .filter((line) => line.trim().length > 0)
    .map((line) => {
      const cleaned = line.replace(/^\*\*/g, '').replace(/\*\*/g, '');
      const colonIndex = cleaned.indexOf(':');
      if (colonIndex === -1) {
        return { term: cleaned.trim(), definition: cleaned.trim() };
      }
      return {
        term: cleaned.substring(0, colonIndex).trim(),
        definition: cleaned.substring(colonIndex + 1).trim()
      };
    })
    .sort((a, b) => a.term.localeCompare(b.term));
}

export function GlossaryView({ conversationId }: GlossaryViewProps) {
  const [entries, setEntries] = useState<GlossaryEntry[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isFetched, setIsFetched] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchGlossary = async (): Promise<void> => {
    setIsLoading(true);
    setError(null);

    try {
      const res = await fetch(
        `/api/conversations/${conversationId}/ai?type=glossary`
      );

      if (!res.ok) {
        throw new Error('Failed to load glossary');
      }

      const data = (await res.json()) as {
        interactions: Array<{ response: string }>;
      };

      if (data.interactions.length > 0) {
        const latest = data.interactions[0];
        setEntries(parseGlossaryEntries(latest.response));
      }
    } catch {
      setError('Failed to load glossary');
    } finally {
      setIsLoading(false);
      setIsFetched(true);
    }
  };

  const generateGlossary = async (): Promise<void> => {
    setIsLoading(true);
    setError(null);

    try {
      const res = await fetch(`/api/conversations/${conversationId}/ai`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'glossary' })
      });

      if (!res.ok) {
        throw new Error('Failed to generate glossary');
      }

      const data = (await res.json()) as {
        interaction: { response: string };
      };
      setEntries(parseGlossaryEntries(data.interaction.response));
    } catch {
      setError('Failed to generate glossary');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void fetchGlossary();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [conversationId]);

  const filteredEntries = useMemo(() => {
    if (!searchQuery.trim()) return entries;
    const query = searchQuery.toLowerCase();
    return entries.filter(
      (entry) =>
        entry.term.toLowerCase().includes(query) ||
        entry.definition.toLowerCase().includes(query)
    );
  }, [entries, searchQuery]);

  const groupedEntries = useMemo(() => {
    const groups: Record<string, GlossaryEntry[]> = {};
    for (const entry of filteredEntries) {
      const letter = entry.term.charAt(0).toUpperCase();
      if (!groups[letter]) {
        groups[letter] = [];
      }
      groups[letter].push(entry);
    }
    return groups;
  }, [filteredEntries]);

  const sortedLetters = Object.keys(groupedEntries).sort();

  return (
    <Card>
      <CardHeader className='pb-2'>
        <CardTitle className='flex items-center gap-2 text-sm'>
          <BookOpenIcon className='size-4' />
          Glossary
        </CardTitle>
      </CardHeader>
      <CardContent>
        {isLoading && (
          <div className='flex flex-col gap-2'>
            <Skeleton className='h-9 w-full' />
            <Skeleton className='h-6 w-full' />
            <Skeleton className='h-6 w-5/6' />
            <Skeleton className='h-6 w-4/6' />
          </div>
        )}

        {error && <p className='text-sm text-red-500'>{error}</p>}

        {!isLoading && isFetched && entries.length === 0 && (
          <div className='flex flex-col items-center gap-2 py-4'>
            <p className='text-muted-foreground text-sm'>
              No glossary generated yet.
            </p>
            <Button
              variant='outline'
              size='sm'
              onClick={() => void generateGlossary()}
            >
              Generate Glossary
            </Button>
          </div>
        )}

        {!isLoading && entries.length > 0 && (
          <div className='flex flex-col gap-3'>
            <div className='relative'>
              <SearchIcon className='text-muted-foreground absolute top-2.5 left-2.5 size-4' />
              <Input
                placeholder='Search terms...'
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className='pl-8'
              />
            </div>

            <ScrollArea className='max-h-80'>
              <div className='flex flex-col gap-3'>
                {sortedLetters.map((letter) => (
                  <div key={letter}>
                    <h4 className='text-muted-foreground mb-1 text-xs font-semibold uppercase'>
                      {letter}
                    </h4>
                    <div className='flex flex-col gap-1.5'>
                      {groupedEntries[letter].map((entry, index) => (
                        <div
                          key={index}
                          className='rounded-md border px-3 py-2'
                        >
                          <span className='text-sm font-medium'>
                            {entry.term}
                          </span>
                          <p className='text-muted-foreground text-xs'>
                            {entry.definition}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}

                {sortedLetters.length === 0 && searchQuery && (
                  <p className='text-muted-foreground py-4 text-center text-sm'>
                    No matching terms found.
                  </p>
                )}
              </div>
            </ScrollArea>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
