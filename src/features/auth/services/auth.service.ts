import { hashPassword, verifyPassword } from '@/lib/auth/password'
import { User } from '@/lib/db/schema'

import { authRepository } from '../repositories/auth.repository'

interface RegisterInput {
  email: string
  password: string
  name: string
}

interface SafeUser {
  id: string
  email: string
  name: string
}

export const authService = {
  async register(input: RegisterInput): Promise<SafeUser> {
    const existingUser = await authRepository.findByEmail(input.email)
    if (existingUser) {
      throw new Error('User already exists')
    }

    const hashedPassword = await hashPassword(input.password)

    const user = await authRepository.create({
      email: input.email,
      password: hashedPassword,
      name: input.name
    })

    return { id: user.id, email: user.email, name: user.name }
  },

  async verifyCredentials(
    email: string,
    password: string
  ): Promise<SafeUser | null> {
    const user = await authRepository.findByEmail(email)
    if (!user) return null

    const isValid = await verifyPassword(password, user.password)
    if (!isValid) return null

    return { id: user.id, email: user.email, name: user.name }
  },

  async getUserById(id: string): Promise<Omit<User, 'password'> | null> {
    return authRepository.findByIdSafe(id)
  }
}
