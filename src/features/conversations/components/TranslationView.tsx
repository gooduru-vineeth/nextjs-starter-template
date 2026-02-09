'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import { LanguagesIcon } from 'lucide-react';

interface TranslationViewProps {
  conversationId: string;
}

const LANGUAGES = [
  { value: 'Spanish', label: 'Spanish' },
  { value: 'French', label: 'French' },
  { value: 'German', label: 'German' },
  { value: 'Italian', label: 'Italian' },
  { value: 'Portuguese', label: 'Portuguese' },
  { value: 'Chinese', label: 'Chinese' },
  { value: 'Japanese', label: 'Japanese' },
  { value: 'Korean', label: 'Korean' },
  { value: 'Arabic', label: 'Arabic' },
  { value: 'Hindi', label: 'Hindi' },
  { value: 'Russian', label: 'Russian' }
] as const;

export function TranslationView({ conversationId }: TranslationViewProps) {
  const [selectedLanguage, setSelectedLanguage] = useState('');
  const [translatedContent, setTranslatedContent] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleTranslate = async (): Promise<void> => {
    if (!selectedLanguage || isLoading) return;

    setIsLoading(true);
    setError(null);
    setTranslatedContent('');

    try {
      const res = await fetch(`/api/conversations/${conversationId}/ai`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'translation',
          options: { targetLanguage: selectedLanguage }
        })
      });

      if (!res.ok) {
        const data = (await res.json()) as { error: string };
        throw new Error(data.error || 'Translation failed');
      }

      const data = (await res.json()) as {
        interaction: { response: string };
      };
      setTranslatedContent(data.interaction.response);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Translation failed';
      setError(message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Card>
      <CardHeader className='pb-2'>
        <CardTitle className='flex items-center gap-2 text-sm'>
          <LanguagesIcon className='size-4' />
          Translation
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className='flex flex-col gap-3'>
          <div className='flex items-center gap-2'>
            <Select
              value={selectedLanguage}
              onValueChange={setSelectedLanguage}
            >
              <SelectTrigger className='flex-1'>
                <SelectValue placeholder='Select language' />
              </SelectTrigger>
              <SelectContent>
                {LANGUAGES.map((lang) => (
                  <SelectItem key={lang.value} value={lang.value}>
                    {lang.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Button
              size='sm'
              onClick={() => void handleTranslate()}
              disabled={!selectedLanguage || isLoading}
            >
              {isLoading ? (
                <span className='size-4 animate-spin rounded-full border-2 border-current border-t-transparent' />
              ) : (
                'Translate'
              )}
            </Button>
          </div>

          {isLoading && (
            <div className='flex flex-col gap-2'>
              <Skeleton className='h-4 w-full' />
              <Skeleton className='h-4 w-5/6' />
              <Skeleton className='h-4 w-4/6' />
            </div>
          )}

          {error && <p className='text-sm text-red-500'>{error}</p>}

          {translatedContent && !isLoading && (
            <ScrollArea className='max-h-80'>
              <div className='rounded-md border p-3'>
                <p className='text-sm whitespace-pre-wrap'>
                  {translatedContent}
                </p>
              </div>
            </ScrollArea>
          )}

          {!translatedContent && !isLoading && !error && (
            <p className='text-muted-foreground py-4 text-center text-sm'>
              Select a language and click Translate to begin.
            </p>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
