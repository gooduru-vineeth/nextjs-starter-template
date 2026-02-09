import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';
import type { Project } from '@/lib/db/schema';

interface ProjectState {
  projects: Project[];
  selectedProject: Project | null;
  isLoading: boolean;
  error: string | null;
}

interface ProjectActions {
  fetchProjects: () => Promise<void>;
  createProject: (input: {
    name: string;
    description?: string;
    color?: string;
    icon?: string;
  }) => Promise<Project | null>;
  updateProject: (
    id: string,
    input: {
      name?: string;
      description?: string;
      color?: string;
      icon?: string;
    }
  ) => Promise<void>;
  deleteProject: (id: string) => Promise<void>;
  selectProject: (project: Project | null) => void;
  reset: () => void;
}

type ProjectStore = ProjectState & ProjectActions;

const initialState: ProjectState = {
  projects: [],
  selectedProject: null,
  isLoading: false,
  error: null
};

export const useProjectStore = create<ProjectStore>()(
  immer((set) => ({
    ...initialState,

    fetchProjects: async (): Promise<void> => {
      set((state) => {
        state.isLoading = true;
        state.error = null;
      });
      try {
        const response = await fetch('/api/projects');
        if (!response.ok) {
          const data = await response.json();
          throw new Error(data.error || 'Failed to fetch projects');
        }
        const projects: Project[] = await response.json();
        set((state) => {
          state.projects = projects;
          state.isLoading = false;
        });
      } catch (error) {
        set((state) => {
          state.error =
            error instanceof Error ? error.message : 'Failed to fetch projects';
          state.isLoading = false;
        });
      }
    },

    createProject: async (input): Promise<Project | null> => {
      set((state) => {
        state.isLoading = true;
        state.error = null;
      });
      try {
        const response = await fetch('/api/projects', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(input)
        });
        if (!response.ok) {
          const data = await response.json();
          throw new Error(data.error || 'Failed to create project');
        }
        const project: Project = await response.json();
        set((state) => {
          state.projects.push(project);
          state.isLoading = false;
        });
        return project;
      } catch (error) {
        set((state) => {
          state.error =
            error instanceof Error ? error.message : 'Failed to create project';
          state.isLoading = false;
        });
        return null;
      }
    },

    updateProject: async (id, input): Promise<void> => {
      set((state) => {
        state.error = null;
      });
      try {
        const response = await fetch(`/api/projects/${id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(input)
        });
        if (!response.ok) {
          const data = await response.json();
          throw new Error(data.error || 'Failed to update project');
        }
        const updated: Project = await response.json();
        set((state) => {
          const index = state.projects.findIndex((p) => p.id === id);
          if (index !== -1) {
            state.projects[index] = updated;
          }
          if (state.selectedProject?.id === id) {
            state.selectedProject = updated;
          }
        });
      } catch (error) {
        set((state) => {
          state.error =
            error instanceof Error ? error.message : 'Failed to update project';
        });
      }
    },

    deleteProject: async (id): Promise<void> => {
      set((state) => {
        state.error = null;
      });
      try {
        const response = await fetch(`/api/projects/${id}`, {
          method: 'DELETE'
        });
        if (!response.ok) {
          const data = await response.json();
          throw new Error(data.error || 'Failed to delete project');
        }
        set((state) => {
          state.projects = state.projects.filter((p) => p.id !== id);
          if (state.selectedProject?.id === id) {
            state.selectedProject = null;
          }
        });
      } catch (error) {
        set((state) => {
          state.error =
            error instanceof Error ? error.message : 'Failed to delete project';
        });
      }
    },

    selectProject: (project): void => {
      set((state) => {
        state.selectedProject = project;
      });
    },

    reset: (): void => {
      set(() => initialState);
    }
  }))
);
