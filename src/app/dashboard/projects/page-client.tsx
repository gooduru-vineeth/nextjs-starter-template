'use client'

import { Heading } from '@/components/ui/heading'
import { Separator } from '@/components/ui/separator'
import { CreateProjectDialog } from '@/features/projects/components/CreateProjectDialog'
import { ProjectList } from '@/features/projects/components/ProjectList'

export function ProjectsPageClient() {
  return (
    <main className='flex flex-1 flex-col gap-4 p-4 pt-0'>
      <div className='flex items-center justify-between'>
        <Heading title='Projects' description='Organize your reading content into projects.' />
        <CreateProjectDialog />
      </div>
      <Separator />
      <ProjectList />
    </main>
  )
}
