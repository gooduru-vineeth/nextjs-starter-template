import { NextRequest, NextResponse } from 'next/server'

import { isSessionError, requireSession } from '@/lib/auth/require-session'
import { ingestionService } from '@/features/ingestion/services/ingestion.service'
import { z } from 'zod'

import { conversationRepository } from '../repositories/conversation.repository'
import { conversationService } from '../services/conversation.service'

const createConversationSchema = z.object({
  title: z.string().min(1).max(200),
  sourceType: z.enum(['text', 'upload', 'url']),
  content: z.string().optional(),
  sourceUrl: z.string().url().optional(),
  sourceFileName: z.string().optional(),
  sourceMimeType: z.string().optional()
})

const updateConversationSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  sortOrder: z.number().int().optional()
})

export const conversationController = {
  async listByProject(
    _request: NextRequest,
    { params }: { params: Promise<{ projectId: string }> }
  ): Promise<NextResponse> {
    const result = await requireSession()
    if (isSessionError(result)) return result.error

    const { projectId } = await params
    const conversations = await conversationService.listByProject(
      projectId,
      result.session.userId
    )
    return NextResponse.json({ conversations })
  },

  async create(
    request: NextRequest,
    { params }: { params: Promise<{ projectId: string }> }
  ): Promise<NextResponse> {
    const result = await requireSession()
    if (isSessionError(result)) return result.error

    try {
      const { projectId } = await params
      const body = await request.json()
      const validated = createConversationSchema.parse(body)

      const conversation = await conversationService.createConversation(
        projectId,
        result.session.userId,
        {
          title: validated.title,
          sourceType: validated.sourceType,
          sourceUrl: validated.sourceUrl,
          sourceFileName: validated.sourceFileName,
          sourceMimeType: validated.sourceMimeType
        }
      )

      // Process content inline (for text and url sources)
      try {
        let extracted: ReturnType<
          typeof ingestionService.extractBlocksFromText
        > = []

        if (validated.sourceType === 'text' && validated.content) {
          extracted = ingestionService.extractBlocksFromText(
            validated.content
          )
        } else if (validated.sourceType === 'url' && validated.sourceUrl) {
          extracted = await ingestionService.extractFromUrl(
            validated.sourceUrl
          )
        }

        if (extracted.length > 0) {
          const { blocks, totalWords } =
            ingestionService.buildContentBlocks(conversation.id, extracted)
          await conversationRepository.insertBlocks(blocks)
          await conversationService.markReady(
            conversation.id,
            totalWords,
            ingestionService.estimateReadTime(totalWords)
          )
        }
      } catch (ingestionError) {
        const message =
          ingestionError instanceof Error
            ? ingestionError.message
            : 'Ingestion failed'
        await conversationService.markError(conversation.id, message)
      }

      // Re-fetch to get updated status
      const updated = await conversationService.getConversation(
        conversation.id,
        result.session.userId
      )

      return NextResponse.json(
        { conversation: updated.conversation },
        { status: 201 }
      )
    } catch (error) {
      if (error instanceof z.ZodError) {
        return NextResponse.json(
          { error: 'Validation failed', details: error.issues },
          { status: 400 }
        )
      }
      return NextResponse.json(
        { error: 'Internal server error' },
        { status: 500 }
      )
    }
  },

  async get(
    _request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
  ): Promise<NextResponse> {
    const result = await requireSession()
    if (isSessionError(result)) return result.error

    try {
      const { id } = await params
      const data = await conversationService.getConversation(
        id,
        result.session.userId
      )
      return NextResponse.json(data)
    } catch (error) {
      if (error instanceof Error) {
        if (error.message === 'Forbidden')
          return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
        if (error.message === 'Conversation not found')
          return NextResponse.json(
            { error: 'Conversation not found' },
            { status: 404 }
          )
      }
      return NextResponse.json(
        { error: 'Internal server error' },
        { status: 500 }
      )
    }
  },

  async update(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
  ): Promise<NextResponse> {
    const result = await requireSession()
    if (isSessionError(result)) return result.error

    try {
      const { id } = await params
      const body = await request.json()
      const validated = updateConversationSchema.parse(body)
      const conversation = await conversationService.updateConversation(
        id,
        result.session.userId,
        validated
      )
      return NextResponse.json({ conversation })
    } catch (error) {
      if (error instanceof z.ZodError) {
        return NextResponse.json(
          { error: 'Validation failed', details: error.issues },
          { status: 400 }
        )
      }
      if (error instanceof Error) {
        if (error.message === 'Forbidden')
          return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
        if (error.message === 'Conversation not found')
          return NextResponse.json(
            { error: 'Conversation not found' },
            { status: 404 }
          )
      }
      return NextResponse.json(
        { error: 'Internal server error' },
        { status: 500 }
      )
    }
  },

  async delete(
    _request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
  ): Promise<NextResponse> {
    const result = await requireSession()
    if (isSessionError(result)) return result.error

    try {
      const { id } = await params
      await conversationService.deleteConversation(
        id,
        result.session.userId
      )
      return NextResponse.json({ success: true })
    } catch (error) {
      if (error instanceof Error) {
        if (error.message === 'Forbidden')
          return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
        if (error.message === 'Conversation not found')
          return NextResponse.json(
            { error: 'Conversation not found' },
            { status: 404 }
          )
      }
      return NextResponse.json(
        { error: 'Internal server error' },
        { status: 500 }
      )
    }
  },

  async uploadAndCreate(
    request: NextRequest,
    { params }: { params: Promise<{ projectId: string }> }
  ): Promise<NextResponse> {
    const result = await requireSession()
    if (isSessionError(result)) return result.error

    try {
      const { projectId } = await params
      const formData = await request.formData()
      const file = formData.get('file') as File | null
      const title = formData.get('title') as string | null

      if (!file) {
        return NextResponse.json(
          { error: 'No file provided' },
          { status: 400 }
        )
      }

      const conversation = await conversationService.createConversation(
        projectId,
        result.session.userId,
        {
          title: title || file.name,
          sourceType: 'upload',
          sourceFileName: file.name,
          sourceMimeType: file.type
        }
      )

      try {
        const arrayBuffer = await file.arrayBuffer()
        const buffer = Buffer.from(arrayBuffer)
        const extracted = await ingestionService.extractFromDocument(
          buffer,
          file.type
        )

        const { blocks, totalWords } =
          ingestionService.buildContentBlocks(conversation.id, extracted)
        await conversationRepository.insertBlocks(blocks)
        await conversationService.markReady(
          conversation.id,
          totalWords,
          ingestionService.estimateReadTime(totalWords)
        )
      } catch (ingestionError) {
        const message =
          ingestionError instanceof Error
            ? ingestionError.message
            : 'Ingestion failed'
        await conversationService.markError(conversation.id, message)
      }

      const updated = await conversationService.getConversation(
        conversation.id,
        result.session.userId
      )

      return NextResponse.json(
        { conversation: updated.conversation },
        { status: 201 }
      )
    } catch {
      return NextResponse.json(
        { error: 'Internal server error' },
        { status: 500 }
      )
    }
  }
}
