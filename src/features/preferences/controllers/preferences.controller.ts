import { NextRequest, NextResponse } from 'next/server'

import { isSessionError, requireSession } from '@/lib/auth/require-session'
import { z } from 'zod'

import { preferencesService } from '../services/preferences.service'

const updatePreferencesSchema = z.object({
  defaultSpeed: z.number().min(0.25).max(4).optional(),
  defaultVoice: z.string().optional(),
  fontSize: z.number().int().min(10).max(32).optional(),
  readingTheme: z.string().optional(),
  autoSaveInterval: z.number().int().min(1).max(60).optional()
})

export const preferencesController = {
  async get(): Promise<NextResponse> {
    const result = await requireSession()
    if (isSessionError(result)) return result.error

    const preferences = await preferencesService.getPreferences(
      result.session.userId
    )
    return NextResponse.json({ preferences })
  },

  async update(request: NextRequest): Promise<NextResponse> {
    const result = await requireSession()
    if (isSessionError(result)) return result.error

    try {
      const body = await request.json()
      const validated = updatePreferencesSchema.parse(body)
      const preferences = await preferencesService.updatePreferences(
        result.session.userId,
        validated
      )
      return NextResponse.json({ preferences })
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
  }
}
