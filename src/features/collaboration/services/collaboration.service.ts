import { projectMemberRepository } from '../repositories/project-member.repository';
import { sharedLinkRepository } from '../repositories/shared-link.repository';
import { projectRepository } from '@/features/projects/repositories/project.repository';
import { conversationRepository } from '@/features/conversations/repositories/conversation.repository';
import { profileRepository } from '@/features/profile/repositories/profile.repository';
import { hashPassword, verifyPassword } from '@/lib/auth/password';
import type { ProjectMember } from '@/lib/db/schema';
import type { SharedLink } from '@/lib/db/schema';
import type { Conversation } from '@/lib/db/schema';
import crypto from 'crypto';

interface CreateShareLinkOptions {
  password?: string;
  expiresAt?: Date;
  maxViews?: number;
}

interface SharedLinkAccessResult {
  conversation: Conversation;
  link: SharedLink;
}

export const collaborationService = {
  async inviteMember(
    projectId: string,
    inviterUserId: string,
    targetEmail: string,
    role: string
  ): Promise<ProjectMember> {
    const project = await projectRepository.findById(projectId);
    if (!project) {
      throw new Error('Project not found');
    }
    if (project.userId !== inviterUserId) {
      throw new Error('Only the project owner can invite members');
    }

    const targetUser = await profileRepository.findByEmail(targetEmail);
    if (!targetUser) {
      throw new Error('User not found with that email');
    }

    if (targetUser.id === inviterUserId) {
      throw new Error('Cannot invite yourself');
    }

    const existing = await projectMemberRepository.findByProjectAndUser(
      projectId,
      targetUser.id
    );
    if (existing) {
      throw new Error('User is already a member of this project');
    }

    return projectMemberRepository.create({
      projectId,
      userId: targetUser.id,
      role,
      invitedByUserId: inviterUserId,
      acceptedAt: null
    });
  },

  async acceptInvitation(
    projectId: string,
    userId: string
  ): Promise<ProjectMember> {
    const member = await projectMemberRepository.findByProjectAndUser(
      projectId,
      userId
    );
    if (!member) {
      throw new Error('No invitation found');
    }
    if (member.acceptedAt) {
      throw new Error('Invitation already accepted');
    }

    const updated = await projectMemberRepository.updateAcceptedAt(
      member.id,
      new Date()
    );
    if (!updated) {
      throw new Error('Failed to accept invitation');
    }
    return updated;
  },

  async removeMember(
    projectId: string,
    requestorUserId: string,
    targetMemberId: string
  ): Promise<boolean> {
    const project = await projectRepository.findById(projectId);
    if (!project) {
      throw new Error('Project not found');
    }
    if (project.userId !== requestorUserId) {
      throw new Error('Only the project owner can remove members');
    }

    const targetMember = await projectMemberRepository.findById(targetMemberId);
    if (!targetMember) {
      throw new Error('Member not found');
    }
    if (targetMember.projectId !== projectId) {
      throw new Error('Member does not belong to this project');
    }
    if (targetMember.role === 'owner') {
      throw new Error('Cannot remove the project owner');
    }

    return projectMemberRepository.delete(targetMemberId);
  },

  async updateMemberRole(
    projectId: string,
    requestorUserId: string,
    targetMemberId: string,
    newRole: string
  ): Promise<ProjectMember> {
    const project = await projectRepository.findById(projectId);
    if (!project) {
      throw new Error('Project not found');
    }
    if (project.userId !== requestorUserId) {
      throw new Error('Only the project owner can change roles');
    }

    const targetMember = await projectMemberRepository.findById(targetMemberId);
    if (!targetMember) {
      throw new Error('Member not found');
    }
    if (targetMember.projectId !== projectId) {
      throw new Error('Member does not belong to this project');
    }
    if (targetMember.role === 'owner') {
      throw new Error('Cannot change the owner role');
    }

    const updated = await projectMemberRepository.updateRole(
      targetMemberId,
      newRole
    );
    if (!updated) {
      throw new Error('Failed to update member role');
    }
    return updated;
  },

  async getUserRole(projectId: string, userId: string): Promise<string | null> {
    const member = await projectMemberRepository.findByProjectAndUser(
      projectId,
      userId
    );
    return member?.role ?? null;
  },

  async listMembers(projectId: string): Promise<ProjectMember[]> {
    return projectMemberRepository.findByProject(projectId);
  },

  async createShareLink(
    conversationId: string,
    userId: string,
    options: CreateShareLinkOptions
  ): Promise<SharedLink> {
    const conversation = await conversationRepository.findById(conversationId);
    if (!conversation) {
      throw new Error('Conversation not found');
    }
    if (conversation.userId !== userId) {
      throw new Error('Not authorized to share this conversation');
    }

    const token = crypto.randomUUID();
    let passwordHash: string | null = null;
    let isPasswordProtected = false;

    if (options.password) {
      passwordHash = await hashPassword(options.password);
      isPasswordProtected = true;
    }

    return sharedLinkRepository.create({
      conversationId,
      createdByUserId: userId,
      token,
      isPasswordProtected,
      passwordHash,
      expiresAt: options.expiresAt ?? null,
      maxViews: options.maxViews ?? null
    });
  },

  async accessShareLink(
    token: string,
    password?: string
  ): Promise<SharedLinkAccessResult> {
    const link = await sharedLinkRepository.findByToken(token);
    if (!link) {
      throw new Error('Share link not found');
    }
    if (!link.isActive) {
      throw new Error('This share link has been revoked');
    }
    if (link.expiresAt && new Date() > link.expiresAt) {
      throw new Error('This share link has expired');
    }
    if (
      link.maxViews !== null &&
      link.viewCount !== null &&
      link.viewCount >= link.maxViews
    ) {
      throw new Error(
        'This share link has reached the maximum number of views'
      );
    }
    if (link.isPasswordProtected) {
      if (!password) {
        throw new Error('Password required');
      }
      if (!link.passwordHash) {
        throw new Error('Share link configuration error');
      }
      const isValid = await verifyPassword(password, link.passwordHash);
      if (!isValid) {
        throw new Error('Invalid password');
      }
    }

    await sharedLinkRepository.incrementViewCount(link.id);

    const conversation = await conversationRepository.findById(
      link.conversationId
    );
    if (!conversation) {
      throw new Error('Conversation not found');
    }

    return { conversation, link };
  },

  async getShareLinkInfo(token: string): Promise<{
    isPasswordProtected: boolean;
    isActive: boolean;
    isExpired: boolean;
    isMaxViewsReached: boolean;
  }> {
    const link = await sharedLinkRepository.findByToken(token);
    if (!link) {
      throw new Error('Share link not found');
    }

    return {
      isPasswordProtected: link.isPasswordProtected ?? false,
      isActive: link.isActive ?? true,
      isExpired: link.expiresAt ? new Date() > link.expiresAt : false,
      isMaxViewsReached:
        link.maxViews !== null &&
        link.viewCount !== null &&
        link.viewCount >= link.maxViews
    };
  },

  async listShareLinks(
    conversationId: string,
    userId: string
  ): Promise<SharedLink[]> {
    const conversation = await conversationRepository.findById(conversationId);
    if (!conversation) {
      throw new Error('Conversation not found');
    }
    if (conversation.userId !== userId) {
      throw new Error(
        'Not authorized to view share links for this conversation'
      );
    }

    return sharedLinkRepository.findByConversation(conversationId);
  },

  async revokeShareLink(linkId: string, userId: string): Promise<void> {
    const link = await sharedLinkRepository.findById(linkId);
    if (!link) {
      throw new Error('Share link not found');
    }
    if (link.createdByUserId !== userId) {
      throw new Error('Not authorized to revoke this share link');
    }

    await sharedLinkRepository.deactivate(linkId);
  }
};
