'use client'

import { useState } from 'react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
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

interface TextPasteFormProps {
  projectId: string
  onCreated: (conversation: ConversationResult) => void
}

export function TextPasteForm({ projectId, onCreated }: TextPasteFormProps) {
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleSubmit = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault()
    if (!content.trim()) return

    setIsSubmitting(true)
    try {
      const response = await fetch(
        `/api/projects/${projectId}/conversations`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title: title.trim() || 'Untitled',
            sourceType: 'text',
            content: content.trim()
          })
        }
      )

      if (!response.ok) {
        const data = await response.json()
        throw new Error(data.error || 'Failed to create')
      }

      const data = await response.json()
      toast.success('Content added')
      onCreated(data.conversation)
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : 'Failed to add content'
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className='space-y-4 pt-4'>
      <div className='grid gap-2'>
        <Label htmlFor='text-title'>Title (optional)</Label>
        <Input
          id='text-title'
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder='Article title'
        />
      </div>
      <div className='grid gap-2'>
        <Label htmlFor='text-content'>Content</Label>
        <Textarea
          id='text-content'
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder='Paste your text here...'
          rows={10}
          required
        />
      </div>
      <Button
        type='submit'
        className='w-full'
        disabled={isSubmitting || !content.trim()}
      >
        {isSubmitting ? 'Processing...' : 'Add Content'}
      </Button>
    </form>
  )
}
