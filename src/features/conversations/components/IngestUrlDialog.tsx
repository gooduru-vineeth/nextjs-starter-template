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
import { useProjectStore } from '@/store/project-store';

interface IngestUrlDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

interface ConversationResponse {
  id: string;
  title: string;
}

function isValidUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function IngestUrlDialog({
  open,
  onOpenChange,
  onSuccess
}: IngestUrlDialogProps): React.ReactElement {
  const [url, setUrl] = useState('');
  const [projectId, setProjectId] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [urlError, setUrlError] = useState('');

  const projects = useProjectStore((state) => state.projects);
  const fetchProjects = useProjectStore((state) => state.fetchProjects);

  useEffect(() => {
    if (open && projects.length === 0) {
      fetchProjects();
    }
  }, [open, projects.length, fetchProjects]);

  const handleUrlChange = (value: string): void => {
    setUrl(value);
    if (value && !isValidUrl(value)) {
      setUrlError('Please enter a valid URL (http:// or https://)');
    } else {
      setUrlError('');
    }
  };

  const handleSubmit = async (): Promise<void> => {
    if (!url.trim()) {
      toast.error('Please enter a URL');
      return;
    }

    if (!isValidUrl(url.trim())) {
      toast.error('Please enter a valid URL (http:// or https://)');
      return;
    }

    if (!projectId) {
      toast.error('Please select a project');
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await fetch('/api/conversations/ingest-url', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          url: url.trim(),
          projectId
        })
      });

      if (!response.ok) {
        const data = (await response.json()) as { error?: string };
        throw new Error(data.error || 'Failed to extract content from URL');
      }

      const conversation = (await response.json()) as ConversationResponse;
      toast.success(`Created "${conversation.title}"`);
      setUrl('');
      setProjectId('');
      setUrlError('');
      onOpenChange(false);
      onSuccess?.();
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : 'Failed to extract content from URL'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className='sm:max-w-[500px]'>
        <DialogHeader>
          <DialogTitle>Import from URL</DialogTitle>
          <DialogDescription>
            Paste a URL to extract and import article content.
          </DialogDescription>
        </DialogHeader>

        <div className='grid gap-4 py-4'>
          <div className='grid gap-2'>
            <Label htmlFor='project-select-url'>Project</Label>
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
            <Label htmlFor='url-input'>URL</Label>
            <Input
              id='url-input'
              type='url'
              placeholder='https://example.com/article'
              value={url}
              onChange={(e) => handleUrlChange(e.target.value)}
              aria-invalid={urlError ? true : undefined}
            />
            {urlError && <p className='text-destructive text-sm'>{urlError}</p>}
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
          <Button onClick={handleSubmit} disabled={isSubmitting || !!urlError}>
            {isSubmitting ? 'Extracting...' : 'Import from URL'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
