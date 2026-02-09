'use client'

import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle
} from '@/components/ui/card'
import { IconFolder } from '@tabler/icons-react'
import { formatDistanceToNow } from 'date-fns'
import Link from 'next/link'

interface ProjectCardProps {
  id: string
  title: string
  description: string | null
  createdAt: string
  conversationCount?: number
}

export function ProjectCard({
  id,
  title,
  description,
  createdAt,
  conversationCount
}: ProjectCardProps) {
  return (
    <Link href={`/dashboard/projects/${id}`}>
      <Card className='hover:bg-muted/50 transition-colors'>
        <CardHeader>
          <div className='flex items-start gap-3'>
            <div className='bg-primary/10 flex h-10 w-10 shrink-0 items-center justify-center rounded-lg'>
              <IconFolder className='text-primary h-5 w-5' />
            </div>
            <div className='min-w-0 flex-1'>
              <CardTitle className='text-base'>{title}</CardTitle>
              {description && (
                <CardDescription className='mt-1 line-clamp-2'>
                  {description}
                </CardDescription>
              )}
              <div className='text-muted-foreground mt-2 flex items-center gap-3 text-xs'>
                <span>
                  {formatDistanceToNow(new Date(createdAt), {
                    addSuffix: true
                  })}
                </span>
                {conversationCount !== undefined && (
                  <span>
                    {conversationCount}{' '}
                    {conversationCount === 1 ? 'item' : 'items'}
                  </span>
                )}
              </div>
            </div>
          </div>
        </CardHeader>
      </Card>
    </Link>
  )
}
