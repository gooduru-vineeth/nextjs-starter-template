'use client';

import { useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useConversationStore } from '@/store/conversation-store';
import { useProjectProgress } from '@/features/reading-progress/hooks/useProjectProgress';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent
} from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Skeleton } from '@/components/ui/skeleton';
import {
  IconPlus,
  IconFileText,
  IconLink,
  IconUpload
} from '@tabler/icons-react';
import type { Project } from '@/lib/db/schema';

interface ProjectConversationListProps {
  project: Project;
}

const SOURCE_TYPE_CONFIG: Record<
  string,
  {
    label: string;
    icon: React.ReactNode;
    variant: 'default' | 'secondary' | 'outline';
  }
> = {
  text: {
    label: 'Text',
    icon: <IconFileText className='size-3' />,
    variant: 'secondary'
  },
  url: {
    label: 'URL',
    icon: <IconLink className='size-3' />,
    variant: 'secondary'
  },
  upload: {
    label: 'Upload',
    icon: <IconUpload className='size-3' />,
    variant: 'secondary'
  }
};

function formatDate(date: Date | string): string {
  const d = new Date(date);
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  });
}

export function ProjectConversationList({
  project
}: ProjectConversationListProps): React.ReactNode {
  const router = useRouter();
  const conversations = useConversationStore((s) => s.conversations);
  const isLoading = useConversationStore((s) => s.isLoading);
  const error = useConversationStore((s) => s.error);
  const fetchConversations = useConversationStore((s) => s.fetchConversations);
  const { progressMap } = useProjectProgress(project.id);

  useEffect(() => {
    fetchConversations(project.id);
  }, [project.id, fetchConversations]);

  const handleConversationClick = useCallback(
    (conversationId: string) => {
      router.push(
        `/dashboard/projects/${project.id}/conversations/${conversationId}`
      );
    },
    [router, project.id]
  );

  if (isLoading) {
    return (
      <div className='space-y-4 p-6'>
        {Array.from({ length: 3 }).map((_, i) => (
          <Skeleton key={i} className='h-32 w-full rounded-xl' />
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className='p-6'>
        <p className='text-destructive text-sm'>{error}</p>
      </div>
    );
  }

  return (
    <div className='p-6'>
      <div className='mb-6 flex items-center justify-between'>
        <div>
          <h1 className='text-2xl font-bold'>{project.name}</h1>
          {project.description && (
            <p className='text-muted-foreground mt-1 text-sm'>
              {project.description}
            </p>
          )}
        </div>
        <Button>
          <IconPlus className='size-4' />
          New Conversation
        </Button>
      </div>

      {conversations.length === 0 ? (
        <div className='flex flex-col items-center justify-center py-16'>
          <IconFileText className='text-muted-foreground mb-4 size-12' />
          <h3 className='text-lg font-medium'>No conversations yet</h3>
          <p className='text-muted-foreground mt-1 text-sm'>
            Add your first content to start reading with AI
          </p>
        </div>
      ) : (
        <div className='grid gap-4'>
          {conversations.map((conversation) => {
            const sourceConfig = SOURCE_TYPE_CONFIG[conversation.sourceType];
            const percent = Math.round(progressMap[conversation.id] ?? 0);
            return (
              <Card
                key={conversation.id}
                className='cursor-pointer transition-shadow hover:shadow-md'
                onClick={() => handleConversationClick(conversation.id)}
              >
                <CardHeader>
                  <div className='flex items-start justify-between'>
                    <CardTitle className='text-base'>
                      {conversation.title}
                    </CardTitle>
                    {sourceConfig && (
                      <Badge variant={sourceConfig.variant}>
                        {sourceConfig.icon}
                        {sourceConfig.label}
                      </Badge>
                    )}
                  </div>
                  <CardDescription>
                    Last accessed: {formatDate(conversation.updatedAt)}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <Progress value={percent} className='h-1.5' />
                  <p className='text-muted-foreground mt-1.5 text-xs'>
                    {percent}% complete
                  </p>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
