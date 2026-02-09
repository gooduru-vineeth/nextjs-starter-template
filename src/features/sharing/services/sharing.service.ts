import { randomBytes } from 'crypto';
import { sharedLinkRepository } from '../repositories/shared-link.repository';
import { projectMemberRepository } from '../repositories/project-member.repository';
import { conversationRepository } from '@/features/conversations/repositories/conversation.repository';
import { projectRepository } from '@/features/projects/repositories/project.repository';
import type { SharedLink, Conversation, ProjectMember } from '@/lib/db/schema';

export const sharingService = {
  async createShareLink(
    conversationId: string,
    userId: string,
    expiresAt?: Date
  ): Promise<SharedLink> {
    const conversation = await conversationRepository.findByIdAndUserId(
      conversationId,
      userId
    );
    if (!conversation) {
      throw new Error('Conversation not found');
    }

    const token = randomBytes(32).toString('hex');

    return sharedLinkRepository.create({
      conversationId,
      createdByUserId: userId,
      token,
      expiresAt: expiresAt ?? null
    });
  },

  async getSharedConversation(token: string): Promise<Conversation | null> {
    const link = await sharedLinkRepository.findByToken(token);
    if (!link) return null;
    if (!link.isActive) return null;

    if (link.expiresAt && new Date() > link.expiresAt) {
      return null;
    }

    return conversationRepository.findById(link.conversationId);
  },

  async isShareLinkExpired(token: string): Promise<boolean> {
    const link = await sharedLinkRepository.findByToken(token);
    if (!link) return false;
    if (!link.isActive) return false;
    if (link.expiresAt && new Date() > link.expiresAt) return true;
    return false;
  },

  async revokeShareLink(linkId: string, userId: string): Promise<void> {
    const link = await sharedLinkRepository.findById(linkId);
    if (!link) {
      throw new Error('Share link not found');
    }
    if (link.createdByUserId !== userId) {
      throw new Error('Share link not found');
    }

    const deactivated = await sharedLinkRepository.deactivate(linkId);
    if (!deactivated) {
      throw new Error('Failed to revoke share link');
    }
  },

  async getShareLinks(
    conversationId: string,
    userId: string
  ): Promise<SharedLink[]> {
    const conversation = await conversationRepository.findByIdAndUserId(
      conversationId,
      userId
    );
    if (!conversation) {
      throw new Error('Conversation not found');
    }

    return sharedLinkRepository.findByConversationId(conversationId);
  },

  async inviteToProject(
    projectId: string,
    inviterUserId: string,
    inviteeUserId: string,
    role: string
  ): Promise<ProjectMember> {
    const project = await projectRepository.findByIdAndUserId(
      projectId,
      inviterUserId
    );
    if (!project) {
      throw new Error('Project not found');
    }

    const existingMember = await projectMemberRepository.findByProjectAndUser(
      projectId,
      inviteeUserId
    );
    if (existingMember) {
      throw new Error('User is already a member of this project');
    }

    return projectMemberRepository.create({
      projectId,
      userId: inviteeUserId,
      role,
      invitedByUserId: inviterUserId
    });
  },

  async removeFromProject(
    projectId: string,
    userId: string,
    memberId: string
  ): Promise<void> {
    const project = await projectRepository.findByIdAndUserId(
      projectId,
      userId
    );
    if (!project) {
      throw new Error('Project not found');
    }

    const deleted = await projectMemberRepository.delete(memberId);
    if (!deleted) {
      throw new Error('Member not found');
    }
  },

  async getProjectMembers(
    projectId: string,
    userId: string
  ): Promise<ProjectMember[]> {
    const project = await projectRepository.findByIdAndUserId(
      projectId,
      userId
    );
    if (!project) {
      throw new Error('Project not found');
    }

    return projectMemberRepository.findByProjectId(projectId);
  }
};
