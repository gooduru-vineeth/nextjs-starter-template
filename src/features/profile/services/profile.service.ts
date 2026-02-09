import { profileRepository } from '../repositories/profile.repository';

interface SafeProfile {
  id: string;
  email: string;
  name: string;
  isActive: boolean | null;
  createdAt: Date;
  updatedAt: Date;
}

interface UpdateProfileInput {
  name?: string;
  email?: string;
}

function excludePassword(user: {
  id: string;
  email: string;
  name: string;
  password: string;
  isActive: boolean | null;
  createdAt: Date;
  updatedAt: Date;
}): SafeProfile {
  const { password: _, ...safeUser } = user;
  return safeUser;
}

export const profileService = {
  async getProfile(userId: string): Promise<SafeProfile> {
    const user = await profileRepository.findById(userId);
    if (!user) {
      throw new Error('User not found');
    }
    return excludePassword(user);
  },

  async updateProfile(
    userId: string,
    input: UpdateProfileInput
  ): Promise<SafeProfile> {
    const user = await profileRepository.findById(userId);
    if (!user) {
      throw new Error('User not found');
    }

    if (input.email && input.email !== user.email) {
      const existingUser = await profileRepository.findByEmail(input.email);
      if (existingUser) {
        throw new Error('Email already in use');
      }
    }

    const updated = await profileRepository.update(userId, input);
    if (!updated) {
      throw new Error('Failed to update profile');
    }
    return excludePassword(updated);
  }
};
