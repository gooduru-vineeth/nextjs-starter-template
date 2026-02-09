'use client';

import { useState, useCallback } from 'react';

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription
} from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';

interface ShareLink {
  id: string;
  token: string;
  isActive: boolean;
  expiresAt: string | null;
  createdAt: string;
}

interface ProjectMember {
  id: string;
  userId: string;
  role: string;
  createdAt: string;
}

interface ShareDialogProps {
  conversationId: string;
  projectId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function ShareDialog({
  conversationId,
  projectId,
  open,
  onOpenChange
}: ShareDialogProps) {
  const [links, setLinks] = useState<ShareLink[]>([]);
  const [members, setMembers] = useState<ProjectMember[]>([]);
  const [isLoadingLinks, setIsLoadingLinks] = useState(false);
  const [isLoadingMembers, setIsLoadingMembers] = useState(false);
  const [copiedLinkId, setCopiedLinkId] = useState<string | null>(null);
  const [inviteUserId, setInviteUserId] = useState('');
  const [inviteRole, setInviteRole] = useState<string>('viewer');
  const [error, setError] = useState<string | null>(null);

  const fetchLinks = useCallback(async () => {
    setIsLoadingLinks(true);
    setError(null);
    try {
      const response = await fetch(
        `/api/conversations/${conversationId}/share`
      );
      if (!response.ok) {
        throw new Error('Failed to fetch share links');
      }
      const data = (await response.json()) as { links: ShareLink[] };
      setLinks(data.links);
    } catch (err) {
      if (err instanceof Error) {
        setError(err.message);
      }
    } finally {
      setIsLoadingLinks(false);
    }
  }, [conversationId]);

  const fetchMembers = useCallback(async () => {
    setIsLoadingMembers(true);
    setError(null);
    try {
      const response = await fetch(`/api/projects/${projectId}/members`);
      if (!response.ok) {
        throw new Error('Failed to fetch members');
      }
      const data = (await response.json()) as { members: ProjectMember[] };
      setMembers(data.members);
    } catch (err) {
      if (err instanceof Error) {
        setError(err.message);
      }
    } finally {
      setIsLoadingMembers(false);
    }
  }, [projectId]);

  const handleOpenChange = useCallback(
    (isOpen: boolean) => {
      if (isOpen) {
        fetchLinks();
        fetchMembers();
      }
      onOpenChange(isOpen);
    },
    [onOpenChange, fetchLinks, fetchMembers]
  );

  const handleGenerateLink = async () => {
    setError(null);
    try {
      const response = await fetch(
        `/api/conversations/${conversationId}/share`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({})
        }
      );
      if (!response.ok) {
        throw new Error('Failed to generate share link');
      }
      await fetchLinks();
    } catch (err) {
      if (err instanceof Error) {
        setError(err.message);
      }
    }
  };

  const handleCopyLink = async (token: string, linkId: string) => {
    const shareUrl = `${window.location.origin}/shared/${token}`;
    await navigator.clipboard.writeText(shareUrl);
    setCopiedLinkId(linkId);
    setTimeout(() => setCopiedLinkId(null), 2000);
  };

  const handleRevokeLink = async (linkId: string) => {
    setError(null);
    try {
      const response = await fetch(
        `/api/conversations/${conversationId}/share`,
        {
          method: 'DELETE',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ linkId })
        }
      );
      if (!response.ok) {
        throw new Error('Failed to revoke share link');
      }
      await fetchLinks();
    } catch (err) {
      if (err instanceof Error) {
        setError(err.message);
      }
    }
  };

  const handleInviteMember = async () => {
    if (!inviteUserId.trim()) return;
    setError(null);
    try {
      const response = await fetch(`/api/projects/${projectId}/members`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: inviteUserId, role: inviteRole })
      });
      if (!response.ok) {
        const data = (await response.json()) as { error: string };
        throw new Error(data.error || 'Failed to invite member');
      }
      setInviteUserId('');
      setInviteRole('viewer');
      await fetchMembers();
    } catch (err) {
      if (err instanceof Error) {
        setError(err.message);
      }
    }
  };

  const handleRemoveMember = async (memberId: string) => {
    setError(null);
    try {
      const response = await fetch(`/api/projects/${projectId}/members`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ memberId })
      });
      if (!response.ok) {
        throw new Error('Failed to remove member');
      }
      await fetchMembers();
    } catch (err) {
      if (err instanceof Error) {
        setError(err.message);
      }
    }
  };

  const activeLinks = links.filter((link) => link.isActive);

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className='sm:max-w-md'>
        <DialogHeader>
          <DialogTitle>Share & Collaborate</DialogTitle>
          <DialogDescription>
            Share this conversation or manage team members.
          </DialogDescription>
        </DialogHeader>

        {error && (
          <div className='rounded-md bg-red-50 p-3 text-sm text-red-600 dark:bg-red-950 dark:text-red-400'>
            {error}
          </div>
        )}

        <Tabs defaultValue='share-link'>
          <TabsList className='w-full'>
            <TabsTrigger value='share-link' className='flex-1'>
              Share Link
            </TabsTrigger>
            <TabsTrigger value='team-members' className='flex-1'>
              Team Members
            </TabsTrigger>
          </TabsList>

          <TabsContent value='share-link' className='space-y-4'>
            <Button
              onClick={handleGenerateLink}
              className='w-full'
              variant='outline'
            >
              Generate Share Link
            </Button>

            {isLoadingLinks && (
              <p className='text-muted-foreground text-sm'>Loading links...</p>
            )}

            {activeLinks.length > 0 && (
              <div className='space-y-3'>
                {activeLinks.map((link) => (
                  <div
                    key={link.id}
                    className='flex items-center gap-2 rounded-md border p-3'
                  >
                    <div className='min-w-0 flex-1'>
                      <p className='truncate font-mono text-xs'>
                        {`${typeof window !== 'undefined' ? window.location.origin : ''}/shared/${link.token}`}
                      </p>
                      {link.expiresAt && (
                        <p className='text-muted-foreground mt-1 text-xs'>
                          Expires:{' '}
                          {new Date(link.expiresAt).toLocaleDateString()}
                        </p>
                      )}
                    </div>
                    <div className='flex gap-1'>
                      <Button
                        size='sm'
                        variant='ghost'
                        onClick={() => handleCopyLink(link.token, link.id)}
                      >
                        {copiedLinkId === link.id ? 'Copied!' : 'Copy'}
                      </Button>
                      <Button
                        size='sm'
                        variant='ghost'
                        className='text-red-600 hover:text-red-700'
                        onClick={() => handleRevokeLink(link.id)}
                      >
                        Revoke
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {!isLoadingLinks && activeLinks.length === 0 && (
              <p className='text-muted-foreground text-center text-sm'>
                No active share links. Generate one to share this conversation.
              </p>
            )}
          </TabsContent>

          <TabsContent value='team-members' className='space-y-4'>
            <div className='flex gap-2'>
              <Input
                placeholder='User ID to invite'
                value={inviteUserId}
                onChange={(e) => setInviteUserId(e.target.value)}
                className='flex-1'
              />
              <Select value={inviteRole} onValueChange={setInviteRole}>
                <SelectTrigger className='w-28'>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value='viewer'>Viewer</SelectItem>
                  <SelectItem value='editor'>Editor</SelectItem>
                  <SelectItem value='admin'>Admin</SelectItem>
                </SelectContent>
              </Select>
              <Button onClick={handleInviteMember} size='sm'>
                Invite
              </Button>
            </div>

            {isLoadingMembers && (
              <p className='text-muted-foreground text-sm'>
                Loading members...
              </p>
            )}

            {members.length > 0 && (
              <div className='space-y-2'>
                {members.map((member) => (
                  <div
                    key={member.id}
                    className='flex items-center justify-between rounded-md border p-3'
                  >
                    <div className='flex items-center gap-2'>
                      <span className='text-sm font-medium'>
                        {member.userId}
                      </span>
                      <Badge variant='secondary'>{member.role}</Badge>
                    </div>
                    <Button
                      size='sm'
                      variant='ghost'
                      className='text-red-600 hover:text-red-700'
                      onClick={() => handleRemoveMember(member.id)}
                    >
                      Remove
                    </Button>
                  </div>
                ))}
              </div>
            )}

            {!isLoadingMembers && members.length === 0 && (
              <p className='text-muted-foreground text-center text-sm'>
                No team members yet. Invite someone to collaborate.
              </p>
            )}
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
