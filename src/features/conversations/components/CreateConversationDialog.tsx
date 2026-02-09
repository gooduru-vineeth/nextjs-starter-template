'use client'

import { useState } from 'react'

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger
} from '@/components/ui/dialog'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useConversationStore } from '@/store/conversation-store'
import { IconPlus } from '@tabler/icons-react'

import { TextPasteForm } from './TextPasteForm'
import { UrlInputForm } from './UrlInputForm'
import { FileUploadForm } from './FileUploadForm'

interface CreateConversationDialogProps {
  projectId: string
}

export function CreateConversationDialog({
  projectId
}: CreateConversationDialogProps) {
  const [open, setOpen] = useState(false)
  const addConversation = useConversationStore(
    (state) => state.addConversation
  )

  const handleCreated = (conversation: {
    id: string
    projectId: string
    title: string
    sourceType: 'text' | 'upload' | 'url'
    wordCount: number | null
    estimatedReadTime: number | null
    status: 'processing' | 'ready' | 'error'
    errorMessage: string | null
    createdAt: string
  }): void => {
    addConversation(conversation)
    setOpen(false)
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <IconPlus className='mr-2 h-4 w-4' />
          Add Content
        </Button>
      </DialogTrigger>
      <DialogContent className='sm:max-w-[600px]'>
        <DialogHeader>
          <DialogTitle>Add Content</DialogTitle>
          <DialogDescription>
            Paste text, provide a URL, or upload a document.
          </DialogDescription>
        </DialogHeader>
        <Tabs defaultValue='text' className='mt-2'>
          <TabsList className='grid w-full grid-cols-3'>
            <TabsTrigger value='text'>Paste Text</TabsTrigger>
            <TabsTrigger value='url'>URL</TabsTrigger>
            <TabsTrigger value='upload'>Upload</TabsTrigger>
          </TabsList>
          <TabsContent value='text'>
            <TextPasteForm
              projectId={projectId}
              onCreated={handleCreated}
            />
          </TabsContent>
          <TabsContent value='url'>
            <UrlInputForm
              projectId={projectId}
              onCreated={handleCreated}
            />
          </TabsContent>
          <TabsContent value='upload'>
            <FileUploadForm
              projectId={projectId}
              onCreated={handleCreated}
            />
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  )
}
