'use client';

import { useEffect } from 'react';
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup
} from '@/components/ui/resizable';
import { useReaderStore } from '@/store/reader-store';
import { contentParserService } from '../services/content-parser.service';
import { ContentDisplay } from './ContentDisplay';
import { TableOfContents } from './TableOfContents';
import { TextSettings } from './TextSettings';
import { AudioControlBar } from './AudioControlBar';
import { usePlaybackShortcuts } from '../hooks/usePlaybackShortcuts';
import { usePositionHeartbeat } from '../hooks/usePositionHeartbeat';
import { usePlaybackStore } from '@/store/playback-store';
import { ScrollArea } from '@/components/ui/scroll-area';
import type { Conversation } from '@/lib/db/schema';

interface ReaderViewProps {
  conversation: Conversation;
}

export function ReaderView({ conversation }: ReaderViewProps) {
  const setConversation = useReaderStore((s) => s.setConversation);
  const setParsedContent = useReaderStore((s) => s.setParsedContent);
  const parsedContent = useReaderStore((s) => s.parsedContent);
  const setCurrentSentence = useReaderStore((s) => s.setCurrentSentence);
  const reset = useReaderStore((s) => s.reset);
  const setCurrentSentenceIndex = usePlaybackStore(
    (s) => s.setCurrentSentenceIndex
  );

  usePlaybackShortcuts();
  usePositionHeartbeat(conversation.id);

  useEffect(() => {
    setConversation(conversation);
    const parsed = contentParserService.parse(conversation.extractedContent);
    setParsedContent(parsed);

    // Resume from saved position
    fetch(`/api/conversations/${conversation.id}/position`)
      .then((res) => res.json())
      .then((data) => {
        if (data.position?.sentenceIndex != null) {
          setCurrentSentence(data.position.sentenceIndex);
          setCurrentSentenceIndex(data.position.sentenceIndex);
        }
      })
      .catch(() => {
        // Silent fail
      });

    return () => {
      reset();
    };
  }, [
    conversation,
    setConversation,
    setParsedContent,
    setCurrentSentence,
    setCurrentSentenceIndex,
    reset
  ]);

  const showToc = parsedContent && parsedContent.sections.length > 1;

  return (
    <div className='flex h-[calc(100vh-4rem)] flex-col'>
      <div className='flex items-center justify-between border-b px-4 py-2'>
        <h1 className='truncate text-lg font-semibold'>{conversation.title}</h1>
        <TextSettings />
      </div>

      <ResizablePanelGroup direction='horizontal' className='flex-1'>
        {showToc && (
          <>
            <ResizablePanel defaultSize={20} minSize={15} maxSize={30}>
              <TableOfContents />
            </ResizablePanel>
            <ResizableHandle />
          </>
        )}

        <ResizablePanel defaultSize={showToc ? 80 : 100}>
          <ScrollArea className='h-full'>
            <ContentDisplay />
          </ScrollArea>
        </ResizablePanel>
      </ResizablePanelGroup>

      <AudioControlBar />
    </div>
  );
}
