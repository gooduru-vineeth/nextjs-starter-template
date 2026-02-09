import { getSession } from '@/lib/auth/session'
import { redirect } from 'next/navigation'

import { ProjectsPageClient } from './page-client'

export default async function ProjectsPage() {
  const session = await getSession()
  if (!session) return redirect('/auth/sign-in')

  return <ProjectsPageClient />
}
