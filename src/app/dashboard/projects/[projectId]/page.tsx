import { getSession } from '@/lib/auth/session'
import { redirect } from 'next/navigation'

import { ProjectDetailClient } from './page-client'

interface ProjectDetailPageProps {
  params: Promise<{ projectId: string }>
}

export default async function ProjectDetailPage({
  params
}: ProjectDetailPageProps) {
  const session = await getSession()
  if (!session) return redirect('/auth/sign-in')

  const { projectId } = await params
  return <ProjectDetailClient projectId={projectId} />
}
