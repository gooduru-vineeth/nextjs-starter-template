'use client'

import { useState, useCallback } from 'react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { IconUpload } from '@tabler/icons-react'
import { toast } from 'sonner'

interface ConversationResult {
  id: string
  projectId: string
  title: string
  sourceType: 'text' | 'upload' | 'url'
  wordCount: number | null
  estimatedReadTime: number | null
  status: 'processing' | 'ready' | 'error'
  errorMessage: string | null
  createdAt: string
}

interface FileUploadFormProps {
  projectId: string
  onCreated: (conversation: ConversationResult) => void
}

const ACCEPTED_TYPES = [
  'text/plain',
  'text/markdown',
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
]

const ACCEPT_STRING = '.txt,.md,.pdf,.docx'

export function FileUploadForm({
  projectId,
  onCreated
}: FileUploadFormProps) {
  const [title, setTitle] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleFileChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const selected = e.target.files?.[0]
      if (!selected) return

      if (!ACCEPTED_TYPES.includes(selected.type)) {
        toast.error('Unsupported file type. Use .txt, .md, .pdf, or .docx')
        return
      }

      setFile(selected)
      if (!title.trim()) {
        setTitle(selected.name.replace(/\.[^.]+$/, ''))
      }
    },
    [title]
  )

  const handleSubmit = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault()
    if (!file) return

    setIsSubmitting(true)
    try {
      const formData = new FormData()
      formData.append('file', file)
      formData.append('title', title.trim() || file.name)

      const response = await fetch(
        `/api/projects/${projectId}/conversations/upload`,
        {
          method: 'POST',
          body: formData
        }
      )

      if (!response.ok) {
        const data = await response.json()
        throw new Error(data.error || 'Failed to upload')
      }

      const data = await response.json()
      toast.success('File uploaded and processed')
      onCreated(data.conversation)
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : 'Failed to upload file'
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className='space-y-4 pt-4'>
      <div className='grid gap-2'>
        <Label htmlFor='upload-title'>Title (optional)</Label>
        <Input
          id='upload-title'
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder='Document title'
        />
      </div>
      <div className='grid gap-2'>
        <Label htmlFor='file-input'>File</Label>
        <div className='flex items-center gap-3'>
          <Input
            id='file-input'
            type='file'
            accept={ACCEPT_STRING}
            onChange={handleFileChange}
            className='flex-1'
          />
        </div>
        <p className='text-muted-foreground text-xs'>
          Supported: .txt, .md, .pdf, .docx
        </p>
      </div>
      {file && (
        <div className='bg-muted flex items-center gap-2 rounded-lg p-3 text-sm'>
          <IconUpload className='h-4 w-4' />
          <span className='truncate'>{file.name}</span>
          <span className='text-muted-foreground shrink-0'>
            ({(file.size / 1024).toFixed(1)} KB)
          </span>
        </div>
      )}
      <Button
        type='submit'
        className='w-full'
        disabled={isSubmitting || !file}
      >
        {isSubmitting ? 'Processing...' : 'Upload & Process'}
      </Button>
    </form>
  )
}
