'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import {
  ResizablePanelGroup,
  ResizablePanel,
  ResizableHandle
} from '@/components/ui/resizable';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { usePlaybackStore } from '@/store/playback-store';
import { ContentRenderer } from './ContentRenderer';
import { TableOfContents } from './TableOfContents';
import { AudioPlayerBar } from './AudioPlayerBar';
import { ReadingSettings } from './ReadingSettings';
import { SummaryPanel } from '@/features/ai/components/SummaryPanel';
import { TakeawaysPanel } from '@/features/ai/components/TakeawaysPanel';
import { QAPanel } from '@/features/ai/components/QAPanel';
import { AnnotationsListPanel } from '@/features/annotations/components/AnnotationsListPanel';
import { HighlightPopover } from '@/features/annotations/components/HighlightPopover';
import { AnnotationOverlay } from '@/features/annotations/components/AnnotationOverlay';
import { usePlaybackShortcuts } from '../hooks/usePlaybackShortcuts';
import { useAudioEngine } from '@/features/tts/hooks/useAudioEngine';
import { useProgressSync } from '@/features/reading-progress/hooks/useProgressSync';
import { usePlaybackSession } from '@/features/analytics/hooks/usePlaybackSession';
import type { Conversation } from '@/lib/db/schema';
import type { StructuredContent } from '../services/ingestion/types';

interface AnnotationData {
  id: string;
  startOffset: number;
  endOffset: number;
  selectedText: string;
  color: string | null;
  note: string | null;
  aiExplanation: string | null;
}

interface ReadingLayoutProps {
  conversation: Conversation;
}

function parseStructuredContent(
  raw: Conversation['structuredContent']
): StructuredContent {
  if (!raw) {
    return { sections: [], wordCount: 0, estimatedReadTime: 0 };
  }
  const content = raw as StructuredContent;
  if (content.sections && Array.isArray(content.sections)) {
    return content;
  }
  return { sections: [], wordCount: 0, estimatedReadTime: 0 };
}

export function ReadingLayout({
  conversation
}: ReadingLayoutProps): React.ReactNode {
  const structuredContent = parseStructuredContent(
    conversation.structuredContent
  );
  const { sections } = structuredContent;
  const totalParagraphs = sections.length;
  const setDuration = usePlaybackStore((s) => s.setDuration);
  const reset = usePlaybackStore((s) => s.reset);
  const contentRef = useRef<HTMLDivElement>(null);
  const [annotations, setAnnotations] = useState<AnnotationData[]>([]);
  const [annotationRefreshKey, setAnnotationRefreshKey] = useState(0);

  const audioEngine = useAudioEngine({
    sections,
    conversationId: conversation.id
  });

  usePlaybackShortcuts({ sections });

  useProgressSync({
    conversationId: conversation.id,
    totalSections: sections.length
  });

  usePlaybackSession({
    conversationId: conversation.id
  });

  const fetchAnnotations = useCallback(async (): Promise<void> => {
    try {
      const response = await fetch(
        `/api/conversations/${conversation.id}/annotations`
      );
      if (response.ok) {
        const data = (await response.json()) as AnnotationData[];
        setAnnotations(data);
      }
    } catch {
      // Silently fail
    }
  }, [conversation.id]);

  useEffect(() => {
    void fetchAnnotations();
  }, [fetchAnnotations, annotationRefreshKey]);

  const handleAnnotationChange = useCallback((): void => {
    setAnnotationRefreshKey((prev) => prev + 1);
  }, []);

  useEffect(() => {
    const estimatedDuration = structuredContent.estimatedReadTime * 60;
    setDuration(estimatedDuration);
    return () => {
      reset();
    };
  }, [structuredContent.estimatedReadTime, setDuration, reset]);

  return (
    <div className='flex h-[calc(100vh-4rem)] flex-col'>
      {/* Header bar with title and settings */}
      <div className='border-b px-4 py-2'>
        <div className='flex items-center justify-between'>
          <h1 className='truncate text-lg font-semibold'>
            {conversation.title}
          </h1>
          <ReadingSettings />
        </div>
      </div>

      {/* Resizable panels */}
      <div className='flex-1 overflow-hidden'>
        <ResizablePanelGroup direction='horizontal'>
          {/* Left panel: Table of Contents */}
          <ResizablePanel
            defaultSize={20}
            minSize={15}
            collapsible
            className='bg-muted/30'
          >
            <TableOfContents structuredContent={structuredContent} />
          </ResizablePanel>

          <ResizableHandle withHandle />

          {/* Center panel: Content */}
          <ResizablePanel defaultSize={60}>
            <ScrollArea className='h-full'>
              <div className='relative'>
                <ContentRenderer
                  structuredContent={structuredContent}
                  contentRef={contentRef}
                />
                <HighlightPopover
                  contentRef={contentRef}
                  conversationId={conversation.id}
                  onAnnotationChange={handleAnnotationChange}
                />
                <AnnotationOverlay
                  annotations={annotations}
                  contentRef={contentRef}
                />
              </div>
            </ScrollArea>
          </ResizablePanel>

          <ResizableHandle withHandle />

          {/* Right panel: AI Features */}
          <ResizablePanel
            defaultSize={20}
            minSize={15}
            collapsible
            className='bg-muted/30'
          >
            <Tabs defaultValue='summary' className='flex h-full flex-col'>
              <div className='border-b px-2 pt-2'>
                <TabsList className='w-full'>
                  <TabsTrigger value='summary' className='flex-1'>
                    Summary
                  </TabsTrigger>
                  <TabsTrigger value='qa' className='flex-1'>
                    Q&A
                  </TabsTrigger>
                  <TabsTrigger value='notes' className='flex-1'>
                    Notes
                  </TabsTrigger>
                </TabsList>
              </div>
              <TabsContent
                value='summary'
                className='mt-0 flex-1 overflow-hidden'
              >
                <ScrollArea className='h-full'>
                  <SummaryPanel conversationId={conversation.id} />
                  <div className='px-4 pb-4'>
                    <TakeawaysPanel conversationId={conversation.id} />
                  </div>
                </ScrollArea>
              </TabsContent>
              <TabsContent value='qa' className='mt-0 flex-1 overflow-hidden'>
                <QAPanel conversationId={conversation.id} />
              </TabsContent>
              <TabsContent
                value='notes'
                className='mt-0 flex-1 overflow-hidden'
              >
                <AnnotationsListPanel
                  conversationId={conversation.id}
                  refreshKey={annotationRefreshKey}
                />
              </TabsContent>
            </Tabs>
          </ResizablePanel>
        </ResizablePanelGroup>
      </div>

      {/* Audio player bar */}
      <AudioPlayerBar
        totalParagraphs={totalParagraphs}
        onPlay={audioEngine.play}
        onPause={audioEngine.pause}
        onSeek={audioEngine.seekToSection}
      />
    </div>
  );
}
