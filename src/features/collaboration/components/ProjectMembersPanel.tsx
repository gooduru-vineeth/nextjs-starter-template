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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger
} from '@/components/ui/alert-dialog';

interface Member {
  id: string;
  projectId: string;
  userId: string;
  role: string;
  invitedByUserId: string;
  invitedAt: string;
  acceptedAt: string | null;
}

interface ProjectMembersPanelProps {
  projectId: string;
  isOwner: boolean;
}

export function ProjectMembersPanel({
  projectId,
  isOwner
}: ProjectMembersPanelProps) {
  const [members, setMembers] = useState<Member[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState('viewer');
  const [inviteDialogOpen, setInviteDialogOpen] = useState(false);
  const [isInviting, setIsInviting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchMembers = useCallback(async () => {
    try {
      const response = await fetch(`/api/projects/${projectId}/members`);
      if (response.ok) {
        const data = await response.json();
        setMembers(data);
      }
    } catch {
      setError('Failed to load members');
    } finally {
      setIsLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    void fetchMembers();
  }, [fetchMembers]);

  async function handleInvite(): Promise<void> {
    setIsInviting(true);
    setError(null);

    try {
      const response = await fetch(`/api/projects/${projectId}/members`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: inviteEmail,
          role: inviteRole
        })
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.error ?? 'Failed to invite member');
        return;
      }

      setInviteEmail('');
      setInviteRole('viewer');
      setInviteDialogOpen(false);
      void fetchMembers();
    } catch {
      setError('An unexpected error occurred');
    } finally {
      setIsInviting(false);
    }
  }

  async function handleRoleChange(
    memberId: string,
    newRole: string
  ): Promise<void> {
    try {
      const response = await fetch(
        `/api/projects/${projectId}/members/${memberId}`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ role: newRole })
        }
      );

      if (response.ok) {
        void fetchMembers();
      }
    } catch {
      setError('Failed to update role');
    }
  }

  async function handleRemove(memberId: string): Promise<void> {
    try {
      const response = await fetch(
        `/api/projects/${projectId}/members/${memberId}`,
        {
          method: 'DELETE'
        }
      );

      if (response.ok) {
        void fetchMembers();
      }
    } catch {
      setError('Failed to remove member');
    }
  }

  function getRoleBadgeVariant(
    role: string
  ): 'default' | 'secondary' | 'outline' {
    switch (role) {
      case 'owner':
        return 'default';
      case 'editor':
        return 'secondary';
      default:
        return 'outline';
    }
  }

  if (isLoading) {
    return <div className='py-4 text-sm'>Loading members...</div>;
  }

  return (
    <div className='space-y-4'>
      <div className='flex items-center justify-between'>
        <h3 className='text-lg font-semibold'>Project Members</h3>
        {isOwner && (
          <Dialog open={inviteDialogOpen} onOpenChange={setInviteDialogOpen}>
            <DialogTrigger asChild>
              <Button size='sm'>Invite</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Invite Member</DialogTitle>
                <DialogDescription>
                  Invite a user to collaborate on this project.
                </DialogDescription>
              </DialogHeader>

              <div className='space-y-4 py-4'>
                <div className='space-y-2'>
                  <Label htmlFor='invite-email'>Email</Label>
                  <Input
                    id='invite-email'
                    type='email'
                    value={inviteEmail}
                    onChange={(e) => setInviteEmail(e.target.value)}
                    placeholder='user@example.com'
                  />
                </div>

                <div className='space-y-2'>
                  <Label htmlFor='invite-role'>Role</Label>
                  <Select value={inviteRole} onValueChange={setInviteRole}>
                    <SelectTrigger>
                      <SelectValue placeholder='Select a role' />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value='editor'>Editor</SelectItem>
                      <SelectItem value='viewer'>Viewer</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {error && <p className='text-sm text-red-500'>{error}</p>}
              </div>

              <DialogFooter>
                <Button
                  onClick={handleInvite}
                  disabled={isInviting || !inviteEmail}
                >
                  {isInviting ? 'Inviting...' : 'Send Invite'}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        )}
      </div>

      {error && members.length > 0 && (
        <p className='text-sm text-red-500'>{error}</p>
      )}

      <div className='space-y-2'>
        {members.length === 0 ? (
          <p className='text-muted-foreground text-sm'>
            No members yet. Invite someone to collaborate.
          </p>
        ) : (
          members.map((member) => (
            <div
              key={member.id}
              className='flex items-center justify-between rounded-md border p-3'
            >
              <div className='flex items-center gap-3'>
                <div>
                  <p className='text-sm font-medium'>{member.userId}</p>
                  <p className='text-muted-foreground text-xs'>
                    {member.acceptedAt ? 'Active' : 'Pending invitation'}
                  </p>
                </div>
                <Badge variant={getRoleBadgeVariant(member.role)}>
                  {member.role}
                </Badge>
              </div>

              {isOwner && member.role !== 'owner' && (
                <div className='flex items-center gap-2'>
                  <Select
                    value={member.role}
                    onValueChange={(value) =>
                      handleRoleChange(member.id, value)
                    }
                  >
                    <SelectTrigger className='w-[100px]'>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value='editor'>Editor</SelectItem>
                      <SelectItem value='viewer'>Viewer</SelectItem>
                    </SelectContent>
                  </Select>

                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button variant='destructive' size='sm'>
                        Remove
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Remove Member</AlertDialogTitle>
                        <AlertDialogDescription>
                          Are you sure you want to remove this member? They will
                          immediately lose access to this project.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction
                          onClick={() => handleRemove(member.id)}
                        >
                          Remove
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
