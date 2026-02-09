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
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import { FileUploader } from '@/components/file-uploader';
import { useProjectStore } from '@/store/project-store';

interface UploadDocumentDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

interface ConversationResponse {
  id: string;
  title: string;
}

const ACCEPTED_FILE_TYPES = {
  'application/pdf': ['.pdf'],
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': [
    '.docx'
  ],
  'text/markdown': ['.md'],
  'text/x-markdown': ['.md'],
  'text/plain': ['.txt']
};

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB

export function UploadDocumentDialog({
  open,
  onOpenChange,
  onSuccess
}: UploadDocumentDialogProps): React.ReactElement {
  const [files, setFiles] = useState<File[]>([]);
  const [projectId, setProjectId] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<Record<string, number>>(
    {}
  );

  const projects = useProjectStore((state) => state.projects);
  const fetchProjects = useProjectStore((state) => state.fetchProjects);

  useEffect(() => {
    if (open && projects.length === 0) {
      fetchProjects();
    }
  }, [open, projects.length, fetchProjects]);

  const handleSubmit = async (): Promise<void> => {
    if (files.length === 0) {
      toast.error('Please select a file to upload');
      return;
    }

    if (!projectId) {
      toast.error('Please select a project');
      return;
    }

    const file = files[0];
    setIsSubmitting(true);
    setUploadProgress({ [file.name]: 0 });

    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('projectId', projectId);

      setUploadProgress({ [file.name]: 50 });

      const response = await fetch('/api/conversations/upload', {
        method: 'POST',
        body: formData
      });

      setUploadProgress({ [file.name]: 100 });

      if (!response.ok) {
        const data = (await response.json()) as { error?: string };
        throw new Error(data.error || 'Failed to upload document');
      }

      const conversation = (await response.json()) as ConversationResponse;
      toast.success(`Created "${conversation.title}"`);
      setFiles([]);
      setProjectId('');
      setUploadProgress({});
      onOpenChange(false);
      onSuccess?.();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : 'Failed to upload document'
      );
      setUploadProgress({});
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className='sm:max-w-[550px]'>
        <DialogHeader>
          <DialogTitle>Upload Document</DialogTitle>
          <DialogDescription>
            Upload a document to extract and import its content. Supported
            formats: PDF, DOCX, TXT, MD. Max size: 10MB.
          </DialogDescription>
        </DialogHeader>

        <div className='grid gap-4 py-4'>
          <div className='grid gap-2'>
            <Label htmlFor='project-select-upload'>Project</Label>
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
            <Label>Document</Label>
            <FileUploader
              value={files}
              onValueChange={setFiles}
              accept={ACCEPTED_FILE_TYPES}
              maxSize={MAX_FILE_SIZE}
              maxFiles={1}
              progresses={uploadProgress}
              disabled={isSubmitting}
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
            {isSubmitting ? 'Uploading...' : 'Upload & Import'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
