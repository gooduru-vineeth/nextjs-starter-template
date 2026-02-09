'use client'

import { create } from 'zustand'
import { immer } from 'zustand/middleware/immer'

interface ProjectItem {
  id: string
  title: string
  description: string | null
  isArchived: boolean | null
  sortOrder: number | null
  createdAt: string
  updatedAt: string
}

interface ProjectState {
  projects: ProjectItem[]
  activeProjectId: string | null
  isLoading: boolean
  error: string | null
}

interface ProjectActions {
  setProjects: (projects: ProjectItem[]) => void
  setActiveProjectId: (id: string | null) => void
  addProject: (project: ProjectItem) => void
  updateProject: (id: string, updates: Partial<ProjectItem>) => void
  removeProject: (id: string) => void
  setLoading: (loading: boolean) => void
  setError: (error: string | null) => void
  fetchProjects: () => Promise<void>
  reset: () => void
}

type ProjectStore = ProjectState & ProjectActions

const initialState: ProjectState = {
  projects: [],
  activeProjectId: null,
  isLoading: false,
  error: null
}

export const useProjectStore = create<ProjectStore>()(
  immer((set) => ({
    ...initialState,

    setProjects: (projects) =>
      set((state) => {
        state.projects = projects
        state.isLoading = false
      }),

    setActiveProjectId: (id) =>
      set((state) => {
        state.activeProjectId = id
      }),

    addProject: (project) =>
      set((state) => {
        state.projects.push(project)
      }),

    updateProject: (id, updates) =>
      set((state) => {
        const index = state.projects.findIndex((p) => p.id === id)
        if (index !== -1) {
          Object.assign(state.projects[index], updates)
        }
      }),

    removeProject: (id) =>
      set((state) => {
        state.projects = state.projects.filter((p) => p.id !== id)
        if (state.activeProjectId === id) {
          state.activeProjectId = null
        }
      }),

    setLoading: (loading) =>
      set((state) => {
        state.isLoading = loading
      }),

    setError: (error) =>
      set((state) => {
        state.error = error
      }),

    fetchProjects: async () => {
      set((state) => {
        state.isLoading = true
        state.error = null
      })
      try {
        const response = await fetch('/api/projects')
        if (!response.ok) throw new Error('Failed to fetch projects')
        const data = await response.json()
        set((state) => {
          state.projects = data.projects
          state.isLoading = false
        })
      } catch (error) {
        set((state) => {
          state.error =
            error instanceof Error ? error.message : 'Unknown error'
          state.isLoading = false
        })
      }
    },

    reset: () => set(() => initialState)
  }))
)
