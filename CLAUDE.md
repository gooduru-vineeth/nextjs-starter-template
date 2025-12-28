# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Development Commands

```bash
# Development server
npm run dev          # or: bun run dev

# Build & Production
npm run build
npm run start

# Linting & Formatting
npm run lint         # Run ESLint
npm run lint:fix     # Fix lint issues and format
npm run lint:strict  # Zero-warning lint check
npm run format       # Format with Prettier

# Database (Drizzle ORM with PostgreSQL)
npx drizzle-kit generate   # Generate migrations
npx drizzle-kit push       # Push schema to database
```

## Environment Variables

Required in `.env.local`:
- `DATABASE_URL` - PostgreSQL connection string
- `JWT_SECRET` - Min 32 chars (generate: `openssl rand -base64 32`)

Optional:
- `NEXT_PUBLIC_SENTRY_DSN` - Sentry error tracking
- `NEXT_PUBLIC_SENTRY_DISABLED` - Set "true" to disable Sentry

---

## TypeScript Rules

### Strict Typing - AVOID `any` and `unknown`

- **Never use `any`** unless absolutely unavoidable (e.g., third-party library constraints)
- **Avoid `unknown`** - narrow types with type guards instead
- Always define explicit return types for functions
- Use `interface` for object shapes, `type` for unions/intersections

```typescript
// BAD
const fetchData = async (id: any) => { ... }
const processItem = (item: unknown) => { ... }

// GOOD
interface User {
  id: string;
  email: string;
  name: string;
}

const fetchUser = async (id: string): Promise<User | null> => { ... }
```

### Type Definitions Location

```
src/types/
├── index.ts          # Re-exports all types
├── api.ts            # API response types
├── auth.ts           # Auth-related types
└── common.ts         # Shared utility types

src/features/<feature>/types.ts  # Feature-specific types
```

### Type Best Practices

```typescript
// Use const assertions for literals
const ROLES = ['admin', 'user', 'guest'] as const;
type Role = (typeof ROLES)[number];

// Use generics for reusable types
interface ApiResponse<T> {
  data: T;
  success: boolean;
  message?: string;
}

// Use discriminated unions for state
type RequestState<T> =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'success'; data: T }
  | { status: 'error'; error: string };
```

---

## State Management (Zustand + Immer)

### Store Structure

Each store in its own file under `src/store/`:

```
src/store/
├── index.ts              # Re-exports all stores
├── auth-store.ts         # Authentication state
├── ui-store.ts           # UI state (modals, sidebars)
└── <feature>-store.ts    # Feature-specific stores
```

### Store Pattern (Required Format)

```typescript
// src/store/user-store.ts
import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';

// 1. Define state interface
interface UserState {
  user: User | null;
  isLoading: boolean;
  error: string | null;
}

// 2. Define actions interface
interface UserActions {
  setUser: (user: User) => void;
  updateUser: (updates: Partial<User>) => void;
  clearUser: () => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  reset: () => void;
}

// 3. Combine into store type
type UserStore = UserState & UserActions;

// 4. Define initial state
const initialState: UserState = {
  user: null,
  isLoading: false,
  error: null
};

// 5. Create store with Immer
export const useUserStore = create<UserStore>()(
  immer((set) => ({
    ...initialState,

    setUser: (user) =>
      set((state) => {
        state.user = user;
        state.error = null;
      }),

    updateUser: (updates) =>
      set((state) => {
        if (state.user) {
          Object.assign(state.user, updates);
        }
      }),

    clearUser: () =>
      set((state) => {
        state.user = null;
      }),

    setLoading: (loading) =>
      set((state) => {
        state.isLoading = loading;
      }),

    setError: (error) =>
      set((state) => {
        state.error = error;
      }),

    // Always provide reset function
    reset: () => set(() => initialState)
  }))
);
```

### Zustand Best Practices

1. **Always use Immer** for nested state updates
2. **Use selectors** to prevent unnecessary re-renders:

```typescript
// BAD - subscribes to entire store
const { user, isLoading } = useUserStore();

// GOOD - only re-renders when specific value changes
const user = useUserStore((state) => state.user);
const isLoading = useUserStore((state) => state.isLoading);

// GOOD - memoized selector for derived data
const userEmail = useUserStore((state) => state.user?.email);
```

3. **Separate concerns** - one store per domain
4. **Always provide reset()** - for cleanup on logout, etc.

---

## Database (Drizzle ORM)

### Schema Structure - ONE TABLE PER FILE

**Each table MUST be in its own file** under `src/lib/db/schemas/`:

```
src/lib/db/
├── index.ts              # Database connection
├── schema.ts             # Re-exports all schemas
└── schemas/
    ├── index.ts          # Barrel export
    ├── users.ts          # Users table
    ├── posts.ts          # Posts table
    ├── comments.ts       # Comments table
    └── relations.ts      # All relations
```

### Schema File Pattern (Required Format)

```typescript
// src/lib/db/schemas/users.ts
import { pgTable, uuid, text, timestamp, boolean } from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: uuid('id').defaultRandom().primaryKey(),
  email: text('email').notNull().unique(),
  password: text('password').notNull(),
  name: text('name').notNull(),
  isActive: boolean('is_active').default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull()
});

// Always export inferred types
export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;
```

### Relations (Separate File)

```typescript
// src/lib/db/schemas/relations.ts
import { relations } from 'drizzle-orm';
import { users } from './users';
import { posts } from './posts';

export const usersRelations = relations(users, ({ many }) => ({
  posts: many(posts)
}));

export const postsRelations = relations(posts, ({ one }) => ({
  author: one(users, {
    fields: [posts.authorId],
    references: [users.id]
  })
}));
```

### Barrel Exports

```typescript
// src/lib/db/schemas/index.ts
export * from './users';
export * from './posts';
export * from './comments';
export * from './relations';

// src/lib/db/schema.ts
export * from './schemas';
```

---

## Architecture Pattern (Controller → Service → Repository)

### Directory Structure (Required)

```
src/features/<feature>/
├── components/           # React components
├── hooks/               # Feature-specific hooks
├── types.ts             # Feature types
├── controllers/         # Handle HTTP requests
│   └── <feature>.controller.ts
├── services/            # Business logic
│   └── <feature>.service.ts
└── repositories/        # Database access (ONLY layer touching Drizzle)
    └── <feature>.repository.ts
```

### Repository Layer (Database Access Only)

**Repositories are the ONLY layer that accesses Drizzle schemas.**

```typescript
// src/features/users/repositories/user.repository.ts
import { db } from '@/lib/db';
import { users, User, NewUser } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';

export const userRepository = {
  async findById(id: string): Promise<User | null> {
    const result = await db.select().from(users).where(eq(users.id, id));
    return result[0] ?? null;
  },

  async findByEmail(email: string): Promise<User | null> {
    const result = await db.select().from(users).where(eq(users.email, email));
    return result[0] ?? null;
  },

  async create(data: NewUser): Promise<User> {
    const result = await db.insert(users).values(data).returning();
    return result[0];
  },

  async update(id: string, data: Partial<NewUser>): Promise<User | null> {
    const result = await db
      .update(users)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(users.id, id))
      .returning();
    return result[0] ?? null;
  },

  async delete(id: string): Promise<boolean> {
    const result = await db.delete(users).where(eq(users.id, id)).returning();
    return result.length > 0;
  }
};
```

### Service Layer (Business Logic)

Services contain business logic and call repositories. **Never access Drizzle directly.**

```typescript
// src/features/users/services/user.service.ts
import { userRepository } from '../repositories/user.repository';
import { hashPassword, verifyPassword } from '@/lib/auth/password';
import { User } from '@/lib/db/schema';

interface CreateUserInput {
  email: string;
  password: string;
  name: string;
}

interface UpdateUserInput {
  name?: string;
  email?: string;
}

export const userService = {
  async getUserById(id: string): Promise<User | null> {
    return userRepository.findById(id);
  },

  async createUser(input: CreateUserInput): Promise<User> {
    // Business logic: check for existing user
    const existingUser = await userRepository.findByEmail(input.email);
    if (existingUser) {
      throw new Error('User with this email already exists');
    }

    // Business logic: hash password
    const hashedPassword = await hashPassword(input.password);

    return userRepository.create({
      email: input.email,
      password: hashedPassword,
      name: input.name
    });
  },

  async updateUser(id: string, input: UpdateUserInput): Promise<User | null> {
    const user = await userRepository.findById(id);
    if (!user) {
      throw new Error('User not found');
    }

    // Business logic: check email uniqueness
    if (input.email && input.email !== user.email) {
      const existingUser = await userRepository.findByEmail(input.email);
      if (existingUser) {
        throw new Error('Email already in use');
      }
    }

    return userRepository.update(id, input);
  },

  async verifyCredentials(email: string, password: string): Promise<User | null> {
    const user = await userRepository.findByEmail(email);
    if (!user) return null;

    const isValid = await verifyPassword(password, user.password);
    return isValid ? user : null;
  }
};
```

### Controller Layer (API Route Handlers)

Controllers handle HTTP request/response. Use Zod for validation.

```typescript
// src/features/users/controllers/user.controller.ts
import { NextRequest, NextResponse } from 'next/server';
import { userService } from '../services/user.service';
import { z } from 'zod';

const createUserSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  name: z.string().min(2)
});

export const userController = {
  async createUser(request: NextRequest): Promise<NextResponse> {
    try {
      const body = await request.json();
      const validated = createUserSchema.parse(body);
      const user = await userService.createUser(validated);

      // Never expose password
      const { password: _, ...safeUser } = user;
      return NextResponse.json(safeUser, { status: 201 });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return NextResponse.json(
          { error: 'Validation failed', details: error.errors },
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
};
```

### API Route Usage

```typescript
// src/app/api/users/route.ts
import { userController } from '@/features/users/controllers/user.controller';

export const POST = userController.createUser;
```

---

## Next.js Best Practices

### Server vs Client Components

```typescript
// Server Component (default - no directive)
export default async function Page() {
  const data = await fetchData(); // Direct server fetch
  return <Dashboard data={data} />;
}

// Client Component (add 'use client')
'use client';
import { useState } from 'react';

export function Counter() {
  const [count, setCount] = useState(0);
  return <button onClick={() => setCount(count + 1)}>{count}</button>;
}
```

### Server Actions

```typescript
// src/features/posts/actions/post.actions.ts
'use server';

import { postService } from '../services/post.service';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';

const createPostSchema = z.object({
  title: z.string().min(1),
  content: z.string().min(10)
});

export async function createPost(formData: FormData): Promise<{ success: boolean; error?: string }> {
  try {
    const validated = createPostSchema.parse({
      title: formData.get('title'),
      content: formData.get('content')
    });

    await postService.create(validated);
    revalidatePath('/posts');
    return { success: true };
  } catch (error) {
    if (error instanceof z.ZodError) {
      return { success: false, error: error.errors[0].message };
    }
    return { success: false, error: 'Failed to create post' };
  }
}
```

### Error & Loading States

```typescript
// src/app/dashboard/error.tsx
'use client';

interface ErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function Error({ error, reset }: ErrorProps) {
  return (
    <div>
      <h2>Something went wrong!</h2>
      <button onClick={reset}>Try again</button>
    </div>
  );
}

// src/app/dashboard/loading.tsx
import { Skeleton } from '@/components/ui/skeleton';

export default function Loading() {
  return <Skeleton className="h-[400px] w-full" />;
}
```

---

## File Naming Conventions

| Type | Convention | Example |
|------|------------|---------|
| Components | PascalCase | `UserCard.tsx` |
| Hooks | camelCase with `use` | `useAuth.ts` |
| Utilities | camelCase | `formatDate.ts` |
| Types | PascalCase | `User`, `ApiResponse` |
| Constants | SCREAMING_SNAKE_CASE | `MAX_RETRY_COUNT` |
| Schema files | kebab-case | `user-settings.ts` |
| Store files | kebab-case + `-store` | `auth-store.ts` |

---

## Import Order

```typescript
// 1. React/Next.js
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';

// 2. Third-party libraries
import { z } from 'zod';
import { eq } from 'drizzle-orm';

// 3. Internal aliases (@/)
import { db } from '@/lib/db';
import { Button } from '@/components/ui/button';

// 4. Relative imports
import { userService } from '../services/user.service';
import type { User } from './types';
```

---

## Code Conventions

- Single quotes, no semicolons (Prettier config)
- JSX uses single quotes
- Tailwind classes sorted by prettier-plugin-tailwindcss
- Husky pre-commit hooks run lint-staged

---

## Git Commit Convention

```
<type>(<scope>): <description>

Types: feat | fix | docs | style | refactor | test | chore

Examples:
feat(auth): add password reset flow
fix(users): handle duplicate email error
refactor(db): split schemas into separate files
```
