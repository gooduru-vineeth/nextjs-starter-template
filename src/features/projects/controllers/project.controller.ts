import { NextRequest, NextResponse } from 'next/server'

import { isSessionError, requireSession } from '@/lib/auth/require-session'
import { z } from 'zod'

import { projectService } from '../services/project.service'

const createProjectSchema = z.object({
  title: z.string().min(1).max(200),
  description: z.string().max(1000).optional()
})

const updateProjectSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  description: z.string().max(1000).optional(),
  isArchived: z.boolean().optional(),
  sortOrder: z.number().int().optional()
})

export const projectController = {
  async list(): Promise<NextResponse> {
    const result = await requireSession()
    if (isSessionError(result)) return result.error

    const projects = await projectService.listProjects(result.session.userId)
    return NextResponse.json({ projects })
  },

  async create(request: NextRequest): Promise<NextResponse> {
    const result = await requireSession()
    if (isSessionError(result)) return result.error

    try {
      const body = await request.json()
      const validated = createProjectSchema.parse(body)
      const project = await projectService.createProject(
        result.session.userId,
        validated
      )
      return NextResponse.json({ project }, { status: 201 })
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
      const data = await projectService.getProject(id, result.session.userId)
      return NextResponse.json(data)
    } catch (error) {
      if (error instanceof Error) {
        if (error.message === 'Forbidden')
          return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
        if (error.message === 'Project not found')
          return NextResponse.json(
            { error: 'Project not found' },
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
      const validated = updateProjectSchema.parse(body)
      const project = await projectService.updateProject(
        id,
        result.session.userId,
        validated
      )
      return NextResponse.json({ project })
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
        if (error.message === 'Project not found')
          return NextResponse.json(
            { error: 'Project not found' },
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
      await projectService.deleteProject(id, result.session.userId)
      return NextResponse.json({ success: true })
    } catch (error) {
      if (error instanceof Error) {
        if (error.message === 'Forbidden')
          return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
        if (error.message === 'Project not found')
          return NextResponse.json(
            { error: 'Project not found' },
            { status: 404 }
          )
      }
      return NextResponse.json(
        { error: 'Internal server error' },
        { status: 500 }
      )
    }
  }
}
