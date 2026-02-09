import { projectRepository } from '../repositories/project.repository';
import { Project } from '@/lib/db/schema';

interface CreateProjectInput {
  name: string;
  description?: string;
  color?: string;
}

interface UpdateProjectInput {
  name?: string;
  description?: string;
  color?: string;
}

export const projectService = {
  async createProject(
    userId: string,
    input: CreateProjectInput
  ): Promise<Project> {
    return projectRepository.create({
      userId,
      name: input.name,
      description: input.description ?? null,
      color: input.color ?? null
    });
  },

  async getUserProjects(userId: string): Promise<Project[]> {
    return projectRepository.findByUserId(userId);
  },

  async getProjectById(id: string, userId: string): Promise<Project> {
    const project = await projectRepository.findByIdAndUserId(id, userId);
    if (!project) {
      throw new Error('Project not found');
    }
    return project;
  },

  async updateProject(
    id: string,
    userId: string,
    input: UpdateProjectInput
  ): Promise<Project> {
    const project = await projectRepository.findByIdAndUserId(id, userId);
    if (!project) {
      throw new Error('Project not found');
    }

    const updated = await projectRepository.update(id, input);
    if (!updated) {
      throw new Error('Failed to update project');
    }
    return updated;
  },

  async deleteProject(id: string, userId: string): Promise<void> {
    const project = await projectRepository.findByIdAndUserId(id, userId);
    if (!project) {
      throw new Error('Project not found');
    }

    const deleted = await projectRepository.delete(id);
    if (!deleted) {
      throw new Error('Failed to delete project');
    }
  },

  async archiveProject(id: string, userId: string): Promise<Project> {
    const project = await projectRepository.findByIdAndUserId(id, userId);
    if (!project) {
      throw new Error('Project not found');
    }

    const updated = await projectRepository.update(id, { isArchived: true });
    if (!updated) {
      throw new Error('Failed to archive project');
    }
    return updated;
  }
};
