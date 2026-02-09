import { redirect, notFound } from 'next/navigation';
import { getSession } from '@/lib/auth/session';
import { projectService } from '@/features/projects/services/project.service';
import { ProjectConversationList } from '@/features/conversations/components/ProjectConversationList';

interface ProjectPageProps {
  params: Promise<{ projectId: string }>;
}

export default async function ProjectPage({
  params
}: ProjectPageProps): Promise<React.ReactNode> {
  const session = await getSession();
  if (!session) {
    redirect('/auth/sign-in');
  }

  const { projectId } = await params;

  let project;
  try {
    project = await projectService.getProject(projectId, session.userId);
  } catch {
    notFound();
  }

  return <ProjectConversationList project={project} />;
}
