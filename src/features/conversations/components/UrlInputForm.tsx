'use client'

import { useState } from 'react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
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

interface UrlInputFormProps {
  projectId: string
  onCreated: (conversation: ConversationResult) => void
}

export function UrlInputForm({ projectId, onCreated }: UrlInputFormProps) {
  const [title, setTitle] = useState('')
  const [url, setUrl] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleSubmit = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault()
    if (!url.trim()) return

    setIsSubmitting(true)
    try {
      const response = await fetch(
        `/api/projects/${projectId}/conversations`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title: title.trim() || url.trim(),
            sourceType: 'url',
            sourceUrl: url.trim()
          })
        }
      )

      if (!response.ok) {
        const data = await response.json()
        throw new Error(data.error || 'Failed to create')
      }

      const data = await response.json()
      toast.success('URL content extracted')
      onCreated(data.conversation)
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : 'Failed to extract URL'
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className='space-y-4 pt-4'>
      <div className='grid gap-2'>
        <Label htmlFor='url-title'>Title (optional)</Label>
        <Input
          id='url-title'
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder='Article title'
        />
      </div>
      <div className='grid gap-2'>
        <Label htmlFor='url-input'>URL</Label>
        <Input
          id='url-input'
          type='url'
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder='https://example.com/article'
          required
        />
      </div>
      <Button
        type='submit'
        className='w-full'
        disabled={isSubmitting || !url.trim()}
      >
        {isSubmitting ? 'Extracting...' : 'Extract Content'}
      </Button>
    </form>
  )
}
