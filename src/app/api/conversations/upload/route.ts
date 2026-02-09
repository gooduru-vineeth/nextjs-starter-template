import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth/session';
import { conversationService } from '@/features/conversations/services/conversation.service';
import { parseDocument } from '@/features/conversations/services/ingestion';

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB

const SUPPORTED_MIME_TYPES = [
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'text/markdown',
  'text/x-markdown',
  'text/plain'
];

export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const formData = await request.formData();
    const file = formData.get('file') as File | null;
    const projectId = formData.get('projectId') as string | null;

    if (!file) {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 });
    }

    if (!projectId) {
      return NextResponse.json(
        { error: 'Project ID is required' },
        { status: 400 }
      );
    }

    // Validate UUID format for projectId
    const uuidRegex =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (!uuidRegex.test(projectId)) {
      return NextResponse.json(
        { error: 'Invalid project ID format' },
        { status: 400 }
      );
    }

    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { error: 'File size exceeds 10MB limit' },
        { status: 400 }
      );
    }

    if (!SUPPORTED_MIME_TYPES.includes(file.type)) {
      return NextResponse.json(
        {
          error: `Unsupported file type: ${file.type}. Supported formats: PDF, DOCX, Markdown, and plain text.`
        },
        { status: 400 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const ingestionResult = await parseDocument(buffer, file.type, file.name);

    const conversation = await conversationService.createConversation(
      session.userId,
      {
        projectId,
        title: ingestionResult.title,
        sourceType: 'upload',
        originalContent: ingestionResult.originalContent,
        extractedContent: ingestionResult.extractedContent,
        structuredContent: ingestionResult.structuredContent,
        language: ingestionResult.language
      }
    );

    return NextResponse.json(conversation, { status: 201 });
  } catch (error) {
    if (error instanceof Error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
