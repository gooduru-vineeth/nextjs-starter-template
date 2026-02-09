'use client';

import { useState, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger
} from '@/components/ui/dialog';

interface ShareLink {
  id: string;
  conversationId: string;
  createdByUserId: string;
  token: string;
  isPasswordProtected: boolean | null;
  expiresAt: string | null;
  maxViews: number | null;
  viewCount: number | null;
  isActive: boolean | null;
  createdAt: string;
}

interface ShareLinkDialogProps {
  conversationId: string;
}

export function ShareLinkDialog({ conversationId }: ShareLinkDialogProps) {
  const [links, setLinks] = useState<ShareLink[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isCreating, setIsCreating] = useState(false);
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [password, setPassword] = useState('');
  const [expiresAt, setExpiresAt] = useState('');
  const [maxViews, setMaxViews] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [copiedToken, setCopiedToken] = useState<string | null>(null);

  const fetchLinks = useCallback(async () => {
    try {
      const response = await fetch(
        `/api/conversations/${conversationId}/share`
      );
      if (response.ok) {
        const data = await response.json();
        setLinks(data);
      }
    } catch {
      setError('Failed to load share links');
    } finally {
      setIsLoading(false);
    }
  }, [conversationId]);

  useEffect(() => {
    void fetchLinks();
  }, [fetchLinks]);

  async function handleCreate(): Promise<void> {
    setIsCreating(true);
    setError(null);

    try {
      const body: Record<string, string | number> = {};
      if (password) body.password = password;
      if (expiresAt) body.expiresAt = new Date(expiresAt).toISOString();
      if (maxViews) body.maxViews = parseInt(maxViews, 10);

      const response = await fetch(
        `/api/conversations/${conversationId}/share`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body)
        }
      );

      const data = await response.json();

      if (!response.ok) {
        setError(data.error ?? 'Failed to create share link');
        return;
      }

      setPassword('');
      setExpiresAt('');
      setMaxViews('');
      setCreateDialogOpen(false);
      void fetchLinks();
    } catch {
      setError('An unexpected error occurred');
    } finally {
      setIsCreating(false);
    }
  }

  async function handleRevoke(linkId: string): Promise<void> {
    try {
      const response = await fetch(
        `/api/conversations/${conversationId}/share/${linkId}`,
        { method: 'DELETE' }
      );

      if (response.ok) {
        void fetchLinks();
      }
    } catch {
      setError('Failed to revoke link');
    }
  }

  function copyToClipboard(token: string): void {
    const url = `${window.location.origin}/shared/${token}`;
    void navigator.clipboard.writeText(url);
    setCopiedToken(token);
    setTimeout(() => setCopiedToken(null), 2000);
  }

  return (
    <div className='space-y-4'>
      <div className='flex items-center justify-between'>
        <h3 className='text-lg font-semibold'>Share Links</h3>
        <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
          <DialogTrigger asChild>
            <Button size='sm'>Create Share Link</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create Share Link</DialogTitle>
              <DialogDescription>
                Create a public link to share this conversation.
              </DialogDescription>
            </DialogHeader>

            <div className='space-y-4 py-4'>
              <div className='space-y-2'>
                <Label htmlFor='share-password'>Password (optional)</Label>
                <Input
                  id='share-password'
                  type='password'
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder='Leave empty for no password'
                />
              </div>

              <div className='space-y-2'>
                <Label htmlFor='share-expires'>Expiry Date (optional)</Label>
                <Input
                  id='share-expires'
                  type='datetime-local'
                  value={expiresAt}
                  onChange={(e) => setExpiresAt(e.target.value)}
                />
              </div>

              <div className='space-y-2'>
                <Label htmlFor='share-max-views'>Max Views (optional)</Label>
                <Input
                  id='share-max-views'
                  type='number'
                  min='1'
                  value={maxViews}
                  onChange={(e) => setMaxViews(e.target.value)}
                  placeholder='Unlimited'
                />
              </div>

              {error && <p className='text-sm text-red-500'>{error}</p>}
            </div>

            <DialogFooter>
              <Button onClick={handleCreate} disabled={isCreating}>
                {isCreating ? 'Creating...' : 'Create Link'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {isLoading ? (
        <p className='text-muted-foreground text-sm'>Loading share links...</p>
      ) : links.length === 0 ? (
        <p className='text-muted-foreground text-sm'>
          No share links created yet.
        </p>
      ) : (
        <div className='space-y-2'>
          {links.map((link) => (
            <div
              key={link.id}
              className='flex items-center justify-between rounded-md border p-3'
            >
              <div className='flex-1 space-y-1'>
                <div className='flex items-center gap-2'>
                  <code className='text-xs'>{link.token.slice(0, 8)}...</code>
                  {link.isActive ? (
                    <Badge variant='secondary'>Active</Badge>
                  ) : (
                    <Badge variant='destructive'>Revoked</Badge>
                  )}
                  {link.isPasswordProtected && (
                    <Badge variant='outline'>Password</Badge>
                  )}
                </div>
                <div className='text-muted-foreground flex gap-3 text-xs'>
                  <span>
                    Views: {link.viewCount ?? 0}
                    {link.maxViews ? ` / ${link.maxViews}` : ''}
                  </span>
                  {link.expiresAt && (
                    <span>
                      Expires: {new Date(link.expiresAt).toLocaleDateString()}
                    </span>
                  )}
                  <span>
                    Created: {new Date(link.createdAt).toLocaleDateString()}
                  </span>
                </div>
              </div>

              <div className='flex items-center gap-2'>
                {link.isActive && (
                  <>
                    <Button
                      variant='outline'
                      size='sm'
                      onClick={() => copyToClipboard(link.token)}
                    >
                      {copiedToken === link.token ? 'Copied!' : 'Copy Link'}
                    </Button>
                    <Button
                      variant='destructive'
                      size='sm'
                      onClick={() => handleRevoke(link.id)}
                    >
                      Revoke
                    </Button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
