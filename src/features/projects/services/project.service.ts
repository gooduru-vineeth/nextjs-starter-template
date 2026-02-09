import { projectRepository } from '../repositories/project.repository';
import type { CreateProjectInput, UpdateProjectInput } from '../types';
import type { Project } from '@/lib/db/schema';

export const projectService = {
  async listProjects(userId: string): Promise<Project[]> {
    return projectRepository.findAllByUserId(userId);
  },

  async getProject(id: string, userId: string): Promise<Project> {
    const project = await projectRepository.findById(id);
    if (!project) {
      throw new Error('Project not found');
    }
    if (project.userId !== userId) {
      throw new Error('Not authorized to access this project');
    }
    return project;
  },

  async createProject(
    userId: string,
    input: CreateProjectInput
  ): Promise<Project> {
    // TODO: Check project count for free tier limit (3 projects)
    const _count = await projectRepository.countByUserId(userId);

    return projectRepository.create({
      userId,
      name: input.name,
      description: input.description,
      color: input.color,
      icon: input.icon
    });
  },

  async updateProject(
    id: string,
    userId: string,
    input: UpdateProjectInput
  ): Promise<Project> {
    const project = await projectRepository.findById(id);
    if (!project) {
      throw new Error('Project not found');
    }
    if (project.userId !== userId) {
      throw new Error('Not authorized to update this project');
    }

    const updated = await projectRepository.update(id, input);
    if (!updated) {
      throw new Error('Failed to update project');
    }
    return updated;
  },

  async deleteProject(id: string, userId: string): Promise<boolean> {
    const project = await projectRepository.findById(id);
    if (!project) {
      throw new Error('Project not found');
    }
    if (project.userId !== userId) {
      throw new Error('Not authorized to delete this project');
    }
    return projectRepository.delete(id);
  },

  async togglePin(id: string, userId: string): Promise<Project> {
    const project = await projectRepository.findById(id);
    if (!project) {
      throw new Error('Project not found');
    }
    if (project.userId !== userId) {
      throw new Error('Not authorized to update this project');
    }

    const updated = await projectRepository.update(id, {
      isPinned: !project.isPinned
    });
    if (!updated) {
      throw new Error('Failed to toggle pin');
    }
    return updated;
  },

  async toggleArchive(id: string, userId: string): Promise<Project> {
    const project = await projectRepository.findById(id);
    if (!project) {
      throw new Error('Project not found');
    }
    if (project.userId !== userId) {
      throw new Error('Not authorized to update this project');
    }

    const updated = await projectRepository.update(id, {
      isArchived: !project.isArchived
    });
    if (!updated) {
      throw new Error('Failed to toggle archive');
    }
    return updated;
  }
};
