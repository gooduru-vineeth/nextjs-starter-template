import { NextRequest, NextResponse } from 'next/server';
import { sharingService } from '../services/sharing.service';
import { getSession } from '@/lib/auth/session';
import * as z from 'zod';

const createShareLinkSchema = z.object({
  expiresAt: z.string().datetime().optional()
});

const revokeShareLinkSchema = z.object({
  linkId: z.string().uuid()
});

const inviteMemberSchema = z.object({
  userId: z.string().uuid(),
  role: z.enum(['viewer', 'editor', 'admin'])
});

const removeMemberSchema = z.object({
  memberId: z.string().uuid()
});

function errorResponse(error: unknown): NextResponse {
  if (error instanceof z.ZodError) {
    return NextResponse.json(
      { error: 'Validation failed', details: error.issues },
      { status: 400 }
    );
  }
  if (error instanceof Error) {
    if (error.message.toLowerCase().includes('not found')) {
      return NextResponse.json({ error: error.message }, { status: 404 });
    }
    if (error.message.toLowerCase().includes('already')) {
      return NextResponse.json({ error: error.message }, { status: 409 });
    }
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
  return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
}

export const sharingController = {
  async createShareLink(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
  ): Promise<NextResponse> {
    try {
      const session = await getSession();
      if (!session) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
      }

      const { id } = await params;
      const body = await request.json();
      const validated = createShareLinkSchema.parse(body);

      const expiresAt = validated.expiresAt
        ? new Date(validated.expiresAt)
        : undefined;

      const link = await sharingService.createShareLink(
        id,
        session.userId,
        expiresAt
      );

      return NextResponse.json({ link }, { status: 201 });
    } catch (error) {
      return errorResponse(error);
    }
  },

  async listShareLinks(
    _request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
  ): Promise<NextResponse> {
    try {
      const session = await getSession();
      if (!session) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
      }

      const { id } = await params;
      const links = await sharingService.getShareLinks(id, session.userId);

      return NextResponse.json({ links });
    } catch (error) {
      return errorResponse(error);
    }
  },

  async revokeShareLink(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
  ): Promise<NextResponse> {
    try {
      const session = await getSession();
      if (!session) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
      }

      const body = await request.json();
      const validated = revokeShareLinkSchema.parse(body);

      await sharingService.revokeShareLink(validated.linkId, session.userId);

      return NextResponse.json({ success: true });
    } catch (error) {
      return errorResponse(error);
    }
  },

  async getSharedConversation(
    _request: NextRequest,
    { params }: { params: Promise<{ token: string }> }
  ): Promise<NextResponse> {
    try {
      const { token } = await params;

      const isExpired = await sharingService.isShareLinkExpired(token);
      if (isExpired) {
        return NextResponse.json(
          { error: 'This shared link has expired' },
          { status: 410 }
        );
      }

      const conversation = await sharingService.getSharedConversation(token);
      if (!conversation) {
        return NextResponse.json(
          { error: 'Shared content not found' },
          { status: 404 }
        );
      }

      return NextResponse.json({
        title: conversation.title,
        extractedContent: conversation.extractedContent
      });
    } catch (error) {
      return errorResponse(error);
    }
  },

  async inviteMember(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
  ): Promise<NextResponse> {
    try {
      const session = await getSession();
      if (!session) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
      }

      const { id } = await params;
      const body = await request.json();
      const validated = inviteMemberSchema.parse(body);

      const member = await sharingService.inviteToProject(
        id,
        session.userId,
        validated.userId,
        validated.role
      );

      return NextResponse.json({ member }, { status: 201 });
    } catch (error) {
      return errorResponse(error);
    }
  },

  async listMembers(
    _request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
  ): Promise<NextResponse> {
    try {
      const session = await getSession();
      if (!session) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
      }

      const { id } = await params;
      const members = await sharingService.getProjectMembers(
        id,
        session.userId
      );

      return NextResponse.json({ members });
    } catch (error) {
      return errorResponse(error);
    }
  },

  async removeMember(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
  ): Promise<NextResponse> {
    try {
      const session = await getSession();
      if (!session) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
      }

      const { id } = await params;
      const body = await request.json();
      const validated = removeMemberSchema.parse(body);

      await sharingService.removeFromProject(
        id,
        session.userId,
        validated.memberId
      );

      return NextResponse.json({ success: true });
    } catch (error) {
      return errorResponse(error);
    }
  }
};
