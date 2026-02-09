'use client';

import Link from 'next/link';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle
} from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import type { Conversation } from '@/lib/db/schema';

interface ConversationCardProps {
  conversation: Conversation;
}

function getStatusBadge(status: string, progress: number) {
  switch (status) {
    case 'completed':
      return <Badge variant='default'>Completed</Badge>;
    case 'in_progress':
      return <Badge variant='secondary'>{progress}%</Badge>;
    default:
      return <Badge variant='outline'>Unread</Badge>;
  }
}

function getSourceLabel(conversation: Conversation): string {
  switch (conversation.sourceType) {
    case 'url':
      return conversation.sourceUrl ?? 'URL';
    case 'upload':
      return conversation.sourceFilename ?? 'Uploaded file';
    default:
      return 'Pasted text';
  }
}

function formatDate(date: Date | null): string {
  if (!date) return '';
  return new Date(date).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric'
  });
}

export function ConversationCard({ conversation }: ConversationCardProps) {
  return (
    <Link href={`/dashboard/conversations/${conversation.id}`}>
      <Card className='hover:bg-muted/50 transition-colors'>
        <CardHeader className='pb-2'>
          <div className='flex items-start justify-between gap-2'>
            <CardTitle className='line-clamp-1 text-base'>
              {conversation.title}
            </CardTitle>
            {getStatusBadge(conversation.status, conversation.readingProgress)}
          </div>
          <CardDescription className='line-clamp-1 text-xs'>
            {getSourceLabel(conversation)}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className='space-y-2'>
            <Progress value={conversation.readingProgress} className='h-1.5' />
            <div className='text-muted-foreground flex justify-between text-xs'>
              <span>{formatDate(conversation.createdAt)}</span>
              {conversation.lastListenedAt && (
                <span>
                  Last listened {formatDate(conversation.lastListenedAt)}
                </span>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}
