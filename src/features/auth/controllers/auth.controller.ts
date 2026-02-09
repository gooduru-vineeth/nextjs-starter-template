import { NextRequest, NextResponse } from 'next/server'

import {
  clearAuthCookie,
  getSession,
  setAuthCookie
} from '@/lib/auth/session'
import { z } from 'zod'

import { authService } from '../services/auth.service'

const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  name: z.string().min(2)
})

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1)
})

export const authController = {
  async register(request: NextRequest): Promise<NextResponse> {
    try {
      const body = await request.json()
      const validated = registerSchema.parse(body)
      const user = await authService.register(validated)

      await setAuthCookie(user.id, user.email)

      return NextResponse.json({ user }, { status: 201 })
    } catch (error) {
      if (error instanceof z.ZodError) {
        return NextResponse.json(
          { error: error.issues },
          { status: 400 }
        )
      }
      if (error instanceof Error && error.message === 'User already exists') {
        return NextResponse.json(
          { error: 'User already exists' },
          { status: 400 }
        )
      }
      return NextResponse.json(
        { error: 'Internal server error' },
        { status: 500 }
      )
    }
  },

  async login(request: NextRequest): Promise<NextResponse> {
    try {
      const body = await request.json()
      const validated = loginSchema.parse(body)
      const user = await authService.verifyCredentials(
        validated.email,
        validated.password
      )

      if (!user) {
        return NextResponse.json(
          { error: 'Invalid credentials' },
          { status: 401 }
        )
      }

      await setAuthCookie(user.id, user.email)

      return NextResponse.json({ user })
    } catch (error) {
      if (error instanceof z.ZodError) {
        return NextResponse.json(
          { error: error.issues },
          { status: 400 }
        )
      }
      return NextResponse.json(
        { error: 'Internal server error' },
        { status: 500 }
      )
    }
  },

  async me(): Promise<NextResponse> {
    const session = await getSession()
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const user = await authService.getUserById(session.userId)
    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }

    return NextResponse.json({ user })
  },

  async logout(): Promise<NextResponse> {
    await clearAuthCookie()
    return NextResponse.json({ success: true })
  }
}
