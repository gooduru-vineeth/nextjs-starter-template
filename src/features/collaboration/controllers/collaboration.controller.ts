import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth/session';
import { collaborationService } from '../services/collaboration.service';
import * as z from 'zod';

const inviteMemberSchema = z.object({
  email: z.string().email(),
  role: z.enum(['editor', 'viewer'])
});

const updateRoleSchema = z.object({
  role: z.enum(['editor', 'viewer'])
});

const createShareLinkSchema = z.object({
  password: z.string().min(4).optional(),
  expiresAt: z.string().datetime().optional(),
  maxViews: z.number().int().positive().optional()
});

const submitPasswordSchema = z.object({
  password: z.string().min(1)
});

export const collaborationController = {
  async listMembers(
    _request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
  ): Promise<NextResponse> {
    try {
      const session = await getSession();
      if (!session) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
      }

      const { id: projectId } = await params;
      const members = await collaborationService.listMembers(projectId);
      return NextResponse.json(members);
    } catch (error) {
      if (error instanceof Error) {
        return NextResponse.json({ error: error.message }, { status: 400 });
      }
      return NextResponse.json(
        { error: 'Internal server error' },
        { status: 500 }
      );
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

      const { id: projectId } = await params;
      const body = await request.json();
      const validated = inviteMemberSchema.parse(body);

      const member = await collaborationService.inviteMember(
        projectId,
        session.userId,
        validated.email,
        validated.role
      );
      return NextResponse.json(member, { status: 201 });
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
  },

  async acceptInvitation(
    _request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
  ): Promise<NextResponse> {
    try {
      const session = await getSession();
      if (!session) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
      }

      const { id: projectId } = await params;
      const member = await collaborationService.acceptInvitation(
        projectId,
        session.userId
      );
      return NextResponse.json(member);
    } catch (error) {
      if (error instanceof Error) {
        return NextResponse.json({ error: error.message }, { status: 400 });
      }
      return NextResponse.json(
        { error: 'Internal server error' },
        { status: 500 }
      );
    }
  },

  async updateMemberRole(
    request: NextRequest,
    { params }: { params: Promise<{ id: string; memberId: string }> }
  ): Promise<NextResponse> {
    try {
      const session = await getSession();
      if (!session) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
      }

      const { id: projectId, memberId } = await params;
      const body = await request.json();
      const validated = updateRoleSchema.parse(body);

      const member = await collaborationService.updateMemberRole(
        projectId,
        session.userId,
        memberId,
        validated.role
      );
      return NextResponse.json(member);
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
  },

  async removeMember(
    _request: NextRequest,
    { params }: { params: Promise<{ id: string; memberId: string }> }
  ): Promise<NextResponse> {
    try {
      const session = await getSession();
      if (!session) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
      }

      const { id: projectId, memberId } = await params;
      await collaborationService.removeMember(
        projectId,
        session.userId,
        memberId
      );
      return NextResponse.json({ success: true });
    } catch (error) {
      if (error instanceof Error) {
        return NextResponse.json({ error: error.message }, { status: 400 });
      }
      return NextResponse.json(
        { error: 'Internal server error' },
        { status: 500 }
      );
    }
  },

  async createShareLink(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
  ): Promise<NextResponse> {
    try {
      const session = await getSession();
      if (!session) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
      }

      const { id: conversationId } = await params;
      const body = await request.json();
      const validated = createShareLinkSchema.parse(body);

      const link = await collaborationService.createShareLink(
        conversationId,
        session.userId,
        {
          password: validated.password,
          expiresAt: validated.expiresAt
            ? new Date(validated.expiresAt)
            : undefined,
          maxViews: validated.maxViews
        }
      );

      const { passwordHash: _, ...safeLink } = link;
      return NextResponse.json(safeLink, { status: 201 });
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

      const { id: conversationId } = await params;
      const links = await collaborationService.listShareLinks(
        conversationId,
        session.userId
      );

      const safeLinks = links.map(({ passwordHash: _, ...rest }) => rest);
      return NextResponse.json(safeLinks);
    } catch (error) {
      if (error instanceof Error) {
        return NextResponse.json({ error: error.message }, { status: 400 });
      }
      return NextResponse.json(
        { error: 'Internal server error' },
        { status: 500 }
      );
    }
  },

  async revokeShareLink(
    _request: NextRequest,
    { params }: { params: Promise<{ id: string; linkId: string }> }
  ): Promise<NextResponse> {
    try {
      const session = await getSession();
      if (!session) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
      }

      const { linkId } = await params;
      await collaborationService.revokeShareLink(linkId, session.userId);
      return NextResponse.json({ success: true });
    } catch (error) {
      if (error instanceof Error) {
        return NextResponse.json({ error: error.message }, { status: 400 });
      }
      return NextResponse.json(
        { error: 'Internal server error' },
        { status: 500 }
      );
    }
  },

  async accessSharedContent(
    _request: NextRequest,
    { params }: { params: Promise<{ token: string }> }
  ): Promise<NextResponse> {
    try {
      const { token } = await params;

      const info = await collaborationService.getShareLinkInfo(token);
      if (!info.isActive) {
        return NextResponse.json(
          { error: 'This share link has been revoked' },
          { status: 410 }
        );
      }
      if (info.isExpired) {
        return NextResponse.json(
          { error: 'This share link has expired' },
          { status: 410 }
        );
      }
      if (info.isMaxViewsReached) {
        return NextResponse.json(
          { error: 'This share link has reached the maximum number of views' },
          { status: 410 }
        );
      }
      if (info.isPasswordProtected) {
        return NextResponse.json({
          requiresPassword: true
        });
      }

      const { conversation } =
        await collaborationService.accessShareLink(token);

      return NextResponse.json({
        requiresPassword: false,
        conversation: {
          title: conversation.title,
          extractedContent: conversation.extractedContent,
          sourceType: conversation.sourceType,
          language: conversation.language,
          createdAt: conversation.createdAt
        }
      });
    } catch (error) {
      if (error instanceof Error) {
        if (error.message === 'Share link not found') {
          return NextResponse.json({ error: error.message }, { status: 404 });
        }
        return NextResponse.json({ error: error.message }, { status: 400 });
      }
      return NextResponse.json(
        { error: 'Internal server error' },
        { status: 500 }
      );
    }
  },

  async submitPassword(
    request: NextRequest,
    { params }: { params: Promise<{ token: string }> }
  ): Promise<NextResponse> {
    try {
      const { token } = await params;
      const body = await request.json();
      const validated = submitPasswordSchema.parse(body);

      const { conversation } = await collaborationService.accessShareLink(
        token,
        validated.password
      );

      return NextResponse.json({
        conversation: {
          title: conversation.title,
          extractedContent: conversation.extractedContent,
          sourceType: conversation.sourceType,
          language: conversation.language,
          createdAt: conversation.createdAt
        }
      });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return NextResponse.json(
          { error: 'Validation failed', details: error.issues },
          { status: 400 }
        );
      }
      if (error instanceof Error) {
        if (error.message === 'Invalid password') {
          return NextResponse.json({ error: error.message }, { status: 403 });
        }
        if (error.message === 'Share link not found') {
          return NextResponse.json({ error: error.message }, { status: 404 });
        }
        return NextResponse.json({ error: error.message }, { status: 400 });
      }
      return NextResponse.json(
        { error: 'Internal server error' },
        { status: 500 }
      );
    }
  }
};
