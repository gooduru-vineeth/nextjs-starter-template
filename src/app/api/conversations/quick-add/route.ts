import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth/session';
import { conversationService } from '@/features/conversations/services/conversation.service';
import { projectRepository } from '@/features/projects/repositories/project.repository';
import * as z from 'zod';

const quickAddSchema = z.object({
  url: z.string().url(),
  title: z.string().optional()
});

export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const validated = quickAddSchema.parse(body);

    // Get user's first project as default
    const projects = await projectRepository.findByUserId(session.userId);
    if (projects.length === 0) {
      return NextResponse.json(
        { error: 'No project found. Create a project first.' },
        { status: 400 }
      );
    }

    const conversation = await conversationService.createFromUrl({
      userId: session.userId,
      projectId: projects[0].id,
      url: validated.url
    });

    return NextResponse.json(
      { id: conversation.id, title: conversation.title },
      { status: 201 }
    );
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Validation failed', details: error.issues },
        { status: 400 }
      );
    }
    if (error instanceof Error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
