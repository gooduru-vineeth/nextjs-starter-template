'use client';

import { useState, useEffect } from 'react';

import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { useProjectStore } from '@/store/project-store';

interface IngestTextDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

interface ConversationResponse {
  id: string;
  title: string;
}

export function IngestTextDialog({
  open,
  onOpenChange,
  onSuccess
}: IngestTextDialogProps): React.ReactElement {
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [projectId, setProjectId] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const projects = useProjectStore((state) => state.projects);
  const fetchProjects = useProjectStore((state) => state.fetchProjects);

  useEffect(() => {
    if (open && projects.length === 0) {
      fetchProjects();
    }
  }, [open, projects.length, fetchProjects]);

  const handleSubmit = async (): Promise<void> => {
    if (!content.trim()) {
      toast.error('Please enter some text content');
      return;
    }

    if (!projectId) {
      toast.error('Please select a project');
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await fetch(`/api/projects/${projectId}/conversations`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: title.trim() || undefined,
          content: content.trim(),
          sourceType: 'text'
        })
      });

      if (!response.ok) {
        const data = (await response.json()) as { error?: string };
        throw new Error(data.error || 'Failed to create conversation');
      }

      const conversation = (await response.json()) as ConversationResponse;
      toast.success(`Created "${conversation.title}"`);
      setTitle('');
      setContent('');
      setProjectId('');
      onOpenChange(false);
      onSuccess?.();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : 'Failed to create conversation'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className='sm:max-w-[600px]'>
        <DialogHeader>
          <DialogTitle>Paste Text</DialogTitle>
          <DialogDescription>
            Paste or type text content to create a new conversation.
          </DialogDescription>
        </DialogHeader>

        <div className='grid gap-4 py-4'>
          <div className='grid gap-2'>
            <Label htmlFor='project-select'>Project</Label>
            <Select value={projectId} onValueChange={setProjectId}>
              <SelectTrigger className='w-full'>
                <SelectValue placeholder='Select a project' />
              </SelectTrigger>
              <SelectContent>
                {projects.map((project) => (
                  <SelectItem key={project.id} value={project.id}>
                    {project.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className='grid gap-2'>
            <Label htmlFor='title-input'>Title (optional)</Label>
            <Input
              id='title-input'
              placeholder='Enter a title or leave blank to auto-detect'
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>

          <div className='grid gap-2'>
            <Label htmlFor='content-textarea'>Content</Label>
            <Textarea
              id='content-textarea'
              placeholder='Paste or type your text content here...'
              value={content}
              onChange={(e) => setContent(e.target.value)}
              className='min-h-[200px]'
            />
          </div>
        </div>

        <DialogFooter>
          <Button
            variant='outline'
            onClick={() => onOpenChange(false)}
            disabled={isSubmitting}
          >
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={isSubmitting}>
            {isSubmitting ? 'Creating...' : 'Create Conversation'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
