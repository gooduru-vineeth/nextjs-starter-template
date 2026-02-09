'use client'

import { useEffect, useState } from 'react'

import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator
} from '@/components/ui/breadcrumb'
import { Separator } from '@/components/ui/separator'
import { Skeleton } from '@/components/ui/skeleton'
import { ConversationList } from '@/features/conversations/components/ConversationList'
import { CreateConversationDialog } from '@/features/conversations/components/CreateConversationDialog'

interface ProjectData {
  project: {
    id: string
    title: string
    description: string | null
  }
}

interface ProjectDetailClientProps {
  projectId: string
}

export function ProjectDetailClient({ projectId }: ProjectDetailClientProps) {
  const [data, setData] = useState<ProjectData | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const fetchProject = async (): Promise<void> => {
      try {
        const response = await fetch(`/api/projects/${projectId}`)
        if (response.ok) {
          const json = await response.json()
          setData(json)
        }
      } finally {
        setIsLoading(false)
      }
    }
    fetchProject()
  }, [projectId])

  if (isLoading) {
    return (
      <main className='flex flex-1 flex-col gap-4 p-4 pt-0'>
        <Skeleton className='h-8 w-64' />
        <Skeleton className='h-4 w-96' />
        <Separator />
        <div className='space-y-3'>
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className='h-[72px] rounded-lg' />
          ))}
        </div>
      </main>
    )
  }

  if (!data) {
    return (
      <main className='flex flex-1 flex-col items-center justify-center p-4'>
        <p className='text-muted-foreground'>Project not found</p>
      </main>
    )
  }

  return (
    <main className='flex flex-1 flex-col gap-4 p-4 pt-0'>
      <Breadcrumb>
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink href='/dashboard/projects'>
              Projects
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbPage>{data.project.title}</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>
      <div className='flex items-center justify-between'>
        <div>
          <h1 className='text-2xl font-bold tracking-tight'>
            {data.project.title}
          </h1>
          {data.project.description && (
            <p className='text-muted-foreground mt-1'>
              {data.project.description}
            </p>
          )}
        </div>
        <CreateConversationDialog projectId={projectId} />
      </div>
      <Separator />
      <ConversationList projectId={projectId} />
    </main>
  )
}
