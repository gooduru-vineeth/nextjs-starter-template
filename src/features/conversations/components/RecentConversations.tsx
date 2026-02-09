'use client';

import { useEffect, useState } from 'react';
import { ConversationCard } from './ConversationCard';
import type { Conversation } from '@/lib/db/schema';

export function RecentConversations() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function loadRecent() {
      try {
        const response = await fetch('/api/conversations?limit=6');
        if (response.ok) {
          const data = await response.json();
          const items = Array.isArray(data) ? data : (data.conversations ?? []);
          setConversations(items);
        }
      } finally {
        setIsLoading(false);
      }
    }
    loadRecent();
  }, []);

  if (isLoading) {
    return (
      <div className='space-y-3'>
        <h2 className='text-lg font-semibold'>Recent</h2>
        <p className='text-muted-foreground text-sm'>Loading...</p>
      </div>
    );
  }

  if (conversations.length === 0) {
    return (
      <div className='space-y-3'>
        <h2 className='text-lg font-semibold'>Recent</h2>
        <p className='text-muted-foreground text-sm'>
          No conversations yet. Add a URL, upload a file, or paste text to get
          started.
        </p>
      </div>
    );
  }

  return (
    <div className='space-y-3'>
      <h2 className='text-lg font-semibold'>Recent</h2>
      <div className='grid gap-3 sm:grid-cols-2 lg:grid-cols-3'>
        {conversations.map((conversation) => (
          <ConversationCard key={conversation.id} conversation={conversation} />
        ))}
      </div>
    </div>
  );
}
