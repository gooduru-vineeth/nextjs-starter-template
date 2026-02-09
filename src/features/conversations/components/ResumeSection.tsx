'use client';

import { useEffect, useState } from 'react';
import { ConversationCard } from './ConversationCard';
import type { Conversation } from '@/lib/db/schema';

export function ResumeSection() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function loadInProgress() {
      try {
        const response = await fetch('/api/conversations?status=in_progress');
        if (response.ok) {
          const data = await response.json();
          const items = Array.isArray(data) ? data : (data.conversations ?? []);
          setConversations(items.slice(0, 3));
        }
      } finally {
        setIsLoading(false);
      }
    }
    loadInProgress();
  }, []);

  if (isLoading) {
    return (
      <div className='space-y-3'>
        <h2 className='text-lg font-semibold'>Continue Listening</h2>
        <p className='text-muted-foreground text-sm'>Loading...</p>
      </div>
    );
  }

  if (conversations.length === 0) return null;

  return (
    <div className='space-y-3'>
      <h2 className='text-lg font-semibold'>Continue Listening</h2>
      <div className='grid gap-3 sm:grid-cols-2 lg:grid-cols-3'>
        {conversations.map((conversation) => (
          <ConversationCard key={conversation.id} conversation={conversation} />
        ))}
      </div>
    </div>
  );
}
