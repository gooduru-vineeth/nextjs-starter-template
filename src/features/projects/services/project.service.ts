import { Project } from '@/lib/db/schema'

import { projectRepository } from '../repositories/project.repository'

interface CreateProjectInput {
  title: string
  description?: string
}

interface UpdateProjectInput {
  title?: string
  description?: string
  isArchived?: boolean
  sortOrder?: number
}

export const projectService = {
  async listProjects(userId: string): Promise<Project[]> {
    return projectRepository.findAllByUserId(userId)
  },

  async getProject(id: string, userId: string): Promise<{
    project: Project
    conversations: Array<{
      id: string
      title: string
      sourceType: string
      wordCount: number | null
      status: string
      createdAt: Date
    }>
  }> {
    const result = await projectRepository.findByIdWithConversations(id)
    if (!result) throw new Error('Project not found')
    if (result.project.userId !== userId) throw new Error('Forbidden')
    return result
  },

  async createProject(
    userId: string,
    input: CreateProjectInput
  ): Promise<Project> {
    return projectRepository.create({
      userId,
      title: input.title,
      description: input.description
    })
  },

  async updateProject(
    id: string,
    userId: string,
    input: UpdateProjectInput
  ): Promise<Project> {
    const project = await projectRepository.findById(id)
    if (!project) throw new Error('Project not found')
    if (project.userId !== userId) throw new Error('Forbidden')

    const updated = await projectRepository.update(id, input)
    if (!updated) throw new Error('Update failed')
    return updated
  },

  async deleteProject(id: string, userId: string): Promise<void> {
    const project = await projectRepository.findById(id)
    if (!project) throw new Error('Project not found')
    if (project.userId !== userId) throw new Error('Forbidden')

    await projectRepository.delete(id)
  }
}
