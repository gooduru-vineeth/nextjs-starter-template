'use client'

import { useEffect } from 'react'

import { Skeleton } from '@/components/ui/skeleton'
import { useProjectStore } from '@/store/project-store'

import { ProjectCard } from './ProjectCard'

export function ProjectList() {
  const projects = useProjectStore((state) => state.projects)
  const isLoading = useProjectStore((state) => state.isLoading)
  const error = useProjectStore((state) => state.error)
  const fetchProjects = useProjectStore((state) => state.fetchProjects)

  useEffect(() => {
    fetchProjects()
  }, [fetchProjects])

  if (isLoading) {
    return (
      <div className='grid gap-4 sm:grid-cols-2 lg:grid-cols-3'>
        {Array.from({ length: 3 }).map((_, i) => (
          <Skeleton key={i} className='h-[120px] rounded-xl' />
        ))}
      </div>
    )
  }

  if (error) {
    return (
      <div className='text-destructive rounded-lg border p-4'>
        Failed to load projects: {error}
      </div>
    )
  }

  if (projects.length === 0) {
    return (
      <div className='flex flex-col items-center justify-center rounded-xl border border-dashed py-12'>
        <p className='text-muted-foreground text-sm'>
          No projects yet. Create your first project to get started.
        </p>
      </div>
    )
  }

  return (
    <div className='grid gap-4 sm:grid-cols-2 lg:grid-cols-3'>
      {projects.map((project) => (
        <ProjectCard
          key={project.id}
          id={project.id}
          title={project.title}
          description={project.description}
          createdAt={project.createdAt}
        />
      ))}
    </div>
  )
}
