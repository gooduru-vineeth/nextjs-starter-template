'use client';

import { useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';

interface IngestFileUploadProps {
  projectId: string;
}

const ACCEPTED_TYPES = [
  'application/pdf',
  'text/plain',
  'text/markdown',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
];

const ACCEPTED_EXTENSIONS = '.pdf,.txt,.md,.docx';

export function IngestFileUpload({ projectId }: IngestFileUploadProps) {
  const router = useRouter();
  const [file, setFile] = useState<File | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);

  const handleFile = useCallback((selectedFile: File) => {
    if (selectedFile.size > 50 * 1024 * 1024) {
      setError('File size must be less than 50MB');
      return;
    }
    setFile(selectedFile);
    setError(null);
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragOver(false);
      const droppedFile = e.dataTransfer.files[0];
      if (droppedFile) handleFile(droppedFile);
    },
    [handleFile]
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) return;

    setIsLoading(true);
    setError(null);

    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('projectId', projectId);
      formData.append('sourceType', 'upload');

      const response = await fetch('/api/conversations/upload', {
        method: 'POST',
        body: formData
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Failed to process file');
      }

      const conversation = await response.json();
      router.push(`/dashboard/conversations/${conversation.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className='space-y-4'>
      <div className='space-y-2'>
        <Label>Document</Label>
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragOver(true);
          }}
          onDragLeave={() => setIsDragOver(false)}
          onDrop={handleDrop}
          className={`flex min-h-[160px] cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed p-6 transition-colors ${
            isDragOver
              ? 'border-primary bg-primary/5'
              : 'border-muted-foreground/25 hover:border-muted-foreground/50'
          }`}
          onClick={() => document.getElementById('file-input')?.click()}
        >
          {file ? (
            <div className='text-center'>
              <p className='font-medium'>{file.name}</p>
              <p className='text-muted-foreground text-sm'>
                {(file.size / 1024).toFixed(1)} KB
              </p>
            </div>
          ) : (
            <div className='text-center'>
              <p className='font-medium'>Drop a file here or click to browse</p>
              <p className='text-muted-foreground text-sm'>
                PDF, TXT, MD, DOCX (max 50MB)
              </p>
            </div>
          )}
          <input
            id='file-input'
            type='file'
            accept={ACCEPTED_EXTENSIONS}
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) handleFile(f);
            }}
            className='hidden'
          />
        </div>
      </div>

      {error && <p className='text-destructive text-sm'>{error}</p>}

      <Button type='submit' disabled={isLoading || !file}>
        {isLoading ? 'Processing...' : 'Upload & Create Conversation'}
      </Button>
    </form>
  );
}
