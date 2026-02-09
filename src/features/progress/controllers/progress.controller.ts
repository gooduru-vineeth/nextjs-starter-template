import { NextRequest, NextResponse } from 'next/server'

import { isSessionError, requireSession } from '@/lib/auth/require-session'
import { z } from 'zod'

import { progressService } from '../services/progress.service'

const updateProgressSchema = z.object({
  blockId: z.string().uuid().optional(),
  charOffset: z.number().int().min(0).optional(),
  percentage: z.number().min(0).max(100).optional(),
  playbackSpeed: z.number().min(0.25).max(4).optional(),
  isComplete: z.boolean().optional()
})

export const progressController = {
  async get(
    _request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
  ): Promise<NextResponse> {
    const result = await requireSession()
    if (isSessionError(result)) return result.error

    const { id } = await params
    const progress = await progressService.getProgress(
      result.session.userId,
      id
    )
    return NextResponse.json({ progress })
  },

  async upsert(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
  ): Promise<NextResponse> {
    const result = await requireSession()
    if (isSessionError(result)) return result.error

    try {
      const { id } = await params
      const body = await request.json()
      const validated = updateProgressSchema.parse(body)
      const progress = await progressService.updateProgress(
        result.session.userId,
        id,
        validated
      )
      return NextResponse.json({ progress })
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

  async reset(
    _request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
  ): Promise<NextResponse> {
    const result = await requireSession()
    if (isSessionError(result)) return result.error

    const { id } = await params
    await progressService.resetProgress(result.session.userId, id)
    return NextResponse.json({ success: true })
  }
}
