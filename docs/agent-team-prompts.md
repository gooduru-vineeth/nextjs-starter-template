# ReadAloud AI — Agent Team Implementation Prompts

Each prompt below is self-contained and copy-pasteable into a Claude Code Task tool call. Phases must be executed in order (P0 → P1 → P2 → ...) unless noted as parallelizable. Each prompt includes all context the agent needs.

---

## How to use

1. Copy the prompt for the phase you want to execute
2. Pass it to the Task tool with `subagent_type: "general-purpose"` and `mode: "bypassPermissions"`
3. Wait for the agent to complete before starting the next dependent phase
4. After each phase, run the gate commands manually to verify

**Parallelizable phases** (can be spawned together AFTER P1 completes):
- P8 (User Preferences) — independent of P2–P7
- P10 (Collaboration) — independent of P2–P7

---

## PHASE P0 — DB Foundation

```
You are implementing Phase P0 (DB Foundation) for the ReadAloud AI platform.

PROJECT ROOT: /Users/vineeth/Documents/PersonalProjects/vineeth/deexa/worktree-1

## WHAT EXISTS

The project is a Next.js app with:
- Single DB schema file at `src/lib/db/schema.ts` containing a `users` table
- DB connection at `src/lib/db/index.ts` using `drizzle(pool, { schema })`
- Auth: JWT via jose (`src/lib/auth/jwt.ts`), bcrypt passwords (`src/lib/auth/password.ts`), cookie sessions (`src/lib/auth/session.ts`)
- Auth store at `src/store/auth-store.ts` (Zustand + Immer + persist)
- API routes at `src/app/api/auth/{login,logout,me,register}/route.ts`
- The register route imports: `import { users } from '@/lib/db/schema'`
- Other auth routes also import from `@/lib/db/schema`
- tsconfig paths: `@/*` → `./src/*`

## YOUR TASK

Restructure the DB layer to one-table-per-file and add all core tables.

### Step 1: Create schemas directory and move users table

Create `src/lib/db/schemas/users.ts`:
```typescript
import { pgTable, text, timestamp, uuid, boolean } from 'drizzle-orm/pg-core'

export const users = pgTable('users', {
  id: uuid('id').defaultRandom().primaryKey(),
  email: text('email').notNull().unique(),
  password: text('password').notNull(),
  name: text('name').notNull(),
  isActive: boolean('is_active').default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull()
})

export type User = typeof users.$inferSelect
export type NewUser = typeof users.$inferInsert
```

NOTE: The existing users table only has (id, email, password, name, createdAt). You are adding `isActive` and `updatedAt`. This is intentional for the new schema.

### Step 2: Create projects table

Create `src/lib/db/schemas/projects.ts`:
```typescript
import { pgTable, text, timestamp, uuid, boolean } from 'drizzle-orm/pg-core'

export const projects = pgTable('projects', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: uuid('user_id').notNull(),
  name: text('name').notNull(),
  description: text('description'),
  color: text('color').default('#6366f1'),
  icon: text('icon'),
  isPinned: boolean('is_pinned').default(false),
  isArchived: boolean('is_archived').default(false),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull()
})

export type Project = typeof projects.$inferSelect
export type NewProject = typeof projects.$inferInsert
```

### Step 3: Create conversations table

Create `src/lib/db/schemas/conversations.ts`:
```typescript
import { pgTable, text, timestamp, uuid, boolean, jsonb } from 'drizzle-orm/pg-core'

export const conversations = pgTable('conversations', {
  id: uuid('id').defaultRandom().primaryKey(),
  projectId: uuid('project_id').notNull(),
  userId: uuid('user_id').notNull(),
  title: text('title').notNull(),
  sourceType: text('source_type').notNull(), // 'text' | 'url' | 'upload'
  sourceUrl: text('source_url'),
  originalContent: text('original_content'),
  extractedContent: text('extracted_content').notNull(),
  structuredContent: jsonb('structured_content'),
  language: text('language').default('en'),
  isStarred: boolean('is_starred').default(false),
  isArchived: boolean('is_archived').default(false),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull()
})

export type Conversation = typeof conversations.$inferSelect
export type NewConversation = typeof conversations.$inferInsert
```

### Step 4: Create reading-progress table

Create `src/lib/db/schemas/reading-progress.ts`:
```typescript
import { pgTable, text, timestamp, uuid, integer, real, uniqueIndex } from 'drizzle-orm/pg-core'

export const readingProgress = pgTable('reading_progress', {
  id: uuid('id').defaultRandom().primaryKey(),
  conversationId: uuid('conversation_id').notNull(),
  userId: uuid('user_id').notNull(),
  characterOffset: integer('character_offset').default(0),
  paragraphIndex: integer('paragraph_index').default(0),
  percentComplete: real('percent_complete').default(0),
  playbackSpeed: real('playback_speed').default(1.0),
  voiceId: text('voice_id'),
  updatedAt: timestamp('updated_at').defaultNow().notNull()
}, (table) => [
  uniqueIndex('reading_progress_conv_user_idx').on(table.conversationId, table.userId)
])

export type ReadingProgress = typeof readingProgress.$inferSelect
export type NewReadingProgress = typeof readingProgress.$inferInsert
```

### Step 5: Create ai-interactions table

Create `src/lib/db/schemas/ai-interactions.ts`:
```typescript
import { pgTable, text, timestamp, uuid, jsonb } from 'drizzle-orm/pg-core'

export const aiInteractions = pgTable('ai_interactions', {
  id: uuid('id').defaultRandom().primaryKey(),
  conversationId: uuid('conversation_id').notNull(),
  userId: uuid('user_id').notNull(),
  type: text('type').notNull(), // 'summary' | 'qa' | 'takeaways' | 'annotation' | 'translation'
  input: text('input'),
  output: text('output').notNull(),
  metadata: jsonb('metadata'),
  createdAt: timestamp('created_at').defaultNow().notNull()
})

export type AiInteraction = typeof aiInteractions.$inferSelect
export type NewAiInteraction = typeof aiInteractions.$inferInsert
```

### Step 6: Create annotations table

Create `src/lib/db/schemas/annotations.ts`:
```typescript
import { pgTable, text, timestamp, uuid, integer } from 'drizzle-orm/pg-core'

export const annotations = pgTable('annotations', {
  id: uuid('id').defaultRandom().primaryKey(),
  conversationId: uuid('conversation_id').notNull(),
  userId: uuid('user_id').notNull(),
  startOffset: integer('start_offset').notNull(),
  endOffset: integer('end_offset').notNull(),
  selectedText: text('selected_text').notNull(),
  note: text('note'),
  aiExplanation: text('ai_explanation'),
  color: text('color').default('#fbbf24'),
  createdAt: timestamp('created_at').defaultNow().notNull()
})

export type Annotation = typeof annotations.$inferSelect
export type NewAnnotation = typeof annotations.$inferInsert
```

### Step 7: Create user-preferences table

Create `src/lib/db/schemas/user-preferences.ts`:
```typescript
import { pgTable, text, timestamp, uuid, integer, real, uniqueIndex } from 'drizzle-orm/pg-core'

export const userPreferences = pgTable('user_preferences', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: uuid('user_id').notNull(),
  defaultVoiceId: text('default_voice_id'),
  defaultSpeed: real('default_speed').default(1.0),
  defaultLanguage: text('default_language').default('en'),
  theme: text('theme').default('system'), // 'light' | 'dark' | 'sepia' | 'system'
  fontSize: integer('font_size').default(16),
  lineSpacing: real('line_spacing').default(1.6),
  progressSyncInterval: integer('progress_sync_interval').default(120),
  updatedAt: timestamp('updated_at').defaultNow().notNull()
}, (table) => [
  uniqueIndex('user_preferences_user_idx').on(table.userId)
])

export type UserPreference = typeof userPreferences.$inferSelect
export type NewUserPreference = typeof userPreferences.$inferInsert
```

### Step 8: Create relations file

Create `src/lib/db/schemas/relations.ts`:
```typescript
import { relations } from 'drizzle-orm'
import { users } from './users'
import { projects } from './projects'
import { conversations } from './conversations'
import { readingProgress } from './reading-progress'
import { aiInteractions } from './ai-interactions'
import { annotations } from './annotations'
import { userPreferences } from './user-preferences'

export const usersRelations = relations(users, ({ many, one }) => ({
  projects: many(projects),
  readingProgress: many(readingProgress),
  preferences: one(userPreferences, {
    fields: [users.id],
    references: [userPreferences.userId]
  })
}))

export const projectsRelations = relations(projects, ({ one, many }) => ({
  user: one(users, {
    fields: [projects.userId],
    references: [users.id]
  }),
  conversations: many(conversations)
}))

export const conversationsRelations = relations(conversations, ({ one, many }) => ({
  project: one(projects, {
    fields: [conversations.projectId],
    references: [projects.id]
  }),
  user: one(users, {
    fields: [conversations.userId],
    references: [users.id]
  }),
  readingProgress: many(readingProgress),
  aiInteractions: many(aiInteractions),
  annotations: many(annotations)
}))

export const readingProgressRelations = relations(readingProgress, ({ one }) => ({
  conversation: one(conversations, {
    fields: [readingProgress.conversationId],
    references: [conversations.id]
  }),
  user: one(users, {
    fields: [readingProgress.userId],
    references: [users.id]
  })
}))

export const aiInteractionsRelations = relations(aiInteractions, ({ one }) => ({
  conversation: one(conversations, {
    fields: [aiInteractions.conversationId],
    references: [conversations.id]
  }),
  user: one(users, {
    fields: [aiInteractions.userId],
    references: [users.id]
  })
}))

export const annotationsRelations = relations(annotations, ({ one }) => ({
  conversation: one(conversations, {
    fields: [annotations.conversationId],
    references: [conversations.id]
  }),
  user: one(users, {
    fields: [annotations.userId],
    references: [users.id]
  })
}))

export const userPreferencesRelations = relations(userPreferences, ({ one }) => ({
  user: one(users, {
    fields: [userPreferences.userId],
    references: [users.id]
  })
}))
```

### Step 9: Create barrel exports

Create `src/lib/db/schemas/index.ts`:
```typescript
export * from './users'
export * from './projects'
export * from './conversations'
export * from './reading-progress'
export * from './ai-interactions'
export * from './annotations'
export * from './user-preferences'
export * from './relations'
```

Update `src/lib/db/schema.ts` to:
```typescript
export * from './schemas'
```

### Step 10: Verify nothing broke

After all files are created:
1. Run `npm run build` to verify all imports resolve
2. Run `npm run lint` to check for lint errors

The key thing: `src/lib/db/schema.ts` re-exports everything from `./schemas`, so all existing imports like `import { users } from '@/lib/db/schema'` will still work.

## RULES
- Single quotes, no semicolons (project uses Prettier)
- Use `drizzle-orm/pg-core` for all column types
- Every table file must export `$inferSelect` and `$inferInsert` types
- Keep each file focused on one table only
- Do NOT modify any auth API routes — they should work with the re-export
```

---

## PHASE P1 — Projects & Conversations CRUD

```
You are implementing Phase P1 (Projects & Conversations CRUD) for the ReadAloud AI platform.

PROJECT ROOT: /Users/vineeth/Documents/PersonalProjects/vineeth/deexa/worktree-1

## WHAT EXISTS

- DB schemas in `src/lib/db/schemas/` with tables: users, projects, conversations, reading_progress, ai_interactions, annotations, user_preferences
- All schemas re-exported from `src/lib/db/schema.ts`
- DB connection at `src/lib/db/index.ts`: `export const db = drizzle(pool, { schema })`
- Auth session: `import { getSession } from '@/lib/auth/session'` returns `{ userId: string, email: string } | null`
- Auth store at `src/store/auth-store.ts` (Zustand + Immer + persist)
- Path alias: `@/*` → `./src/*`

## ARCHITECTURE PATTERN (MUST FOLLOW)

Controller → Service → Repository
- Repository: ONLY layer that imports Drizzle schemas and `db`. Returns typed data.
- Service: Business logic, calls repository. NEVER imports Drizzle directly.
- Controller: Handles NextRequest/NextResponse, Zod validation, calls service. Returns HTTP responses.

## YOUR TASK

Build the full CRUD stack for Projects and Conversations.

### Part A: Projects Feature

Create these files:

**1. `src/features/projects/types.ts`**
```typescript
export interface CreateProjectInput {
  name: string
  description?: string
  color?: string
  icon?: string
}

export interface UpdateProjectInput {
  name?: string
  description?: string
  color?: string
  icon?: string
}
```

**2. `src/features/projects/repositories/project.repository.ts`**

Import `db` from `@/lib/db` and `projects` from `@/lib/db/schema`. Use `eq` from `drizzle-orm`.

Methods (all async, explicitly typed returns):
- `findAllByUserId(userId: string): Promise<Project[]>` — ordered by isPinned desc, updatedAt desc
- `findById(id: string): Promise<Project | null>` — returns first result or null
- `create(data: NewProject): Promise<Project>` — insert + returning
- `update(id: string, data: Partial<NewProject>): Promise<Project | null>` — set updatedAt to new Date()
- `delete(id: string): Promise<boolean>` — returns true if deleted
- `countByUserId(userId: string): Promise<number>` — for tier limits

Export as `export const projectRepository = { ... }`

**3. `src/features/projects/services/project.service.ts`**

Import `projectRepository`. Business logic:
- `listProjects(userId)` — call repo
- `getProject(id, userId)` — fetch and verify ownership (project.userId === userId), throw if not owner
- `createProject(userId, input: CreateProjectInput)` — check count (free tier limit = 3, skip for now, just add a TODO comment), then create
- `updateProject(id, userId, input: UpdateProjectInput)` — verify ownership, then update
- `deleteProject(id, userId)` — verify ownership, then delete
- `togglePin(id, userId)` — fetch, verify ownership, update isPinned to !current
- `toggleArchive(id, userId)` — fetch, verify ownership, update isArchived to !current

Export as `export const projectService = { ... }`

**4. `src/features/projects/controllers/project.controller.ts`**

Import NextRequest, NextResponse, getSession, projectService, z (zod).

Define Zod schemas:
```typescript
const createProjectSchema = z.object({
  name: z.string().min(1).max(100),
  description: z.string().max(500).optional(),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
  icon: z.string().max(50).optional()
})

const updateProjectSchema = createProjectSchema.partial()
```

Controller methods — each takes (request: NextRequest, context?: { params }) and:
1. Gets session via `getSession()`, returns 401 if null
2. Validates body with Zod (for POST/PATCH)
3. Calls service
4. Returns NextResponse.json with proper status codes

Methods:
- `list(request)` → 200 with projects array
- `create(request)` → 201 with created project
- `getById(request, { params })` → 200 with project or 404
- `update(request, { params })` → 200 with updated project
- `remove(request, { params })` → 200 with { success: true }
- `togglePin(request, { params })` → 200 with updated project
- `toggleArchive(request, { params })` → 200 with updated project

Error handling: catch ZodError → 400, catch Error → 400 with message, catch unknown → 500.

Export as `export const projectController = { ... }`

**5. API Routes:**

`src/app/api/projects/route.ts`:
```typescript
import { projectController } from '@/features/projects/controllers/project.controller'
export const GET = projectController.list
export const POST = projectController.create
```

`src/app/api/projects/[id]/route.ts`:
```typescript
import { projectController } from '@/features/projects/controllers/project.controller'
export const GET = projectController.getById
export const PATCH = projectController.update
export const DELETE = projectController.remove
```

`src/app/api/projects/[id]/pin/route.ts`:
```typescript
import { projectController } from '@/features/projects/controllers/project.controller'
export const PATCH = projectController.togglePin
```

`src/app/api/projects/[id]/archive/route.ts`:
```typescript
import { projectController } from '@/features/projects/controllers/project.controller'
export const PATCH = projectController.toggleArchive
```

IMPORTANT: In Next.js App Router, dynamic route params are accessed as:
```typescript
async function handler(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  // ...
}
```
The `params` is a Promise that must be awaited in Next.js 16.

### Part B: Conversations Feature

Same pattern. Create:

**1. `src/features/conversations/types.ts`**
```typescript
export type SourceType = 'text' | 'url' | 'upload'

export interface CreateConversationInput {
  projectId: string
  title: string
  sourceType: SourceType
  sourceUrl?: string
  originalContent?: string
  extractedContent: string
  structuredContent?: Record<string, unknown>
  language?: string
}

export interface UpdateConversationInput {
  title?: string
  isStarred?: boolean
  isArchived?: boolean
}
```

**2. `src/features/conversations/repositories/conversation.repository.ts`**

Methods:
- `findAllByProjectId(projectId: string): Promise<Conversation[]>` — ordered by isStarred desc, updatedAt desc
- `findById(id: string): Promise<Conversation | null>`
- `create(data: NewConversation): Promise<Conversation>`
- `update(id: string, data: Partial<NewConversation>): Promise<Conversation | null>`
- `delete(id: string): Promise<boolean>`
- `countByProjectId(projectId: string): Promise<number>`
- `moveTo(id: string, newProjectId: string): Promise<Conversation | null>` — updates projectId and updatedAt

**3. `src/features/conversations/services/conversation.service.ts`**

Business logic:
- Verify user owns the parent project before any operation (fetch project, check userId)
- `listConversations(projectId, userId)` — verify project ownership, return conversations
- `getConversation(id, userId)` — fetch conversation, verify userId matches
- `createConversation(userId, input)` — verify project ownership, check count limit (free tier = 10, TODO), create
- `updateConversation(id, userId, input)` — verify ownership, update
- `deleteConversation(id, userId)` — verify ownership, delete
- `moveConversation(id, userId, newProjectId)` — verify ownership of BOTH source and target projects, then move

**4. `src/features/conversations/controllers/conversation.controller.ts`**

Zod schemas for create and update. Same error handling pattern.

**5. API Routes:**

`src/app/api/projects/[id]/conversations/route.ts` → GET (list by project), POST (create in project)
`src/app/api/conversations/[id]/route.ts` → GET, PATCH, DELETE
`src/app/api/conversations/[id]/move/route.ts` → PATCH { projectId }

### Part C: Zustand Stores

**`src/store/project-store.ts`**

Follow the exact pattern from `src/store/auth-store.ts` (Zustand + Immer). Do NOT use persist for this store.

```typescript
import { create } from 'zustand'
import { immer } from 'zustand/middleware/immer'
import type { Project } from '@/lib/db/schema'

interface ProjectState {
  projects: Project[]
  selectedProject: Project | null
  isLoading: boolean
  error: string | null
}

interface ProjectActions {
  fetchProjects: () => Promise<void>
  createProject: (input: { name: string; description?: string; color?: string; icon?: string }) => Promise<Project | null>
  updateProject: (id: string, input: { name?: string; description?: string; color?: string; icon?: string }) => Promise<void>
  deleteProject: (id: string) => Promise<void>
  selectProject: (project: Project | null) => void
  reset: () => void
}

type ProjectStore = ProjectState & ProjectActions
```

Actions make fetch calls to the API routes. On success, update state. On error, set error message.

**`src/store/conversation-store.ts`**

Same pattern:
```typescript
interface ConversationState {
  conversations: Conversation[]
  selectedConversation: Conversation | null
  isLoading: boolean
  error: string | null
}
```

Actions: `fetchConversations(projectId)`, `createConversation(input)`, `updateConversation(id, input)`, `deleteConversation(id)`, `selectConversation(conv | null)`, `reset()`

### Part D: Shared API response type

Create `src/types/api.ts`:
```typescript
export interface ApiResponse<T> {
  data: T
  success: boolean
  message?: string
}

export interface ApiErrorResponse {
  error: string
  details?: unknown
}
```

Create `src/types/index.ts`:
```typescript
export * from './api'
```

## RULES
- Single quotes, no semicolons
- Every function has explicit return type
- No `any` or `unknown` types
- Repository is the ONLY layer that imports from `@/lib/db` or `@/lib/db/schema`
- Service throws errors, controller catches and returns HTTP responses
- Zustand stores use Immer middleware and provide reset()
- Use selectors in stores, not destructuring

## VERIFICATION
After completing all files, run:
1. `npm run lint`
2. `npm run build`
Fix any errors before finishing.
```

---

## PHASE P2 — Content Ingestion

```
You are implementing Phase P2 (Content Ingestion) for the ReadAloud AI platform.

PROJECT ROOT: /Users/vineeth/Documents/PersonalProjects/vineeth/deexa/worktree-1

## WHAT EXISTS

- Full Projects & Conversations CRUD (repo → service → controller pattern)
- Conversations table has: sourceType ('text'|'url'|'upload'), sourceUrl, originalContent, extractedContent, structuredContent (jsonb), language
- Conversation service at `src/features/conversations/services/conversation.service.ts`
- Auth: `getSession()` from `@/lib/auth/session` returns `{ userId, email } | null`
- DB: Drizzle + PostgreSQL, schemas in `src/lib/db/schemas/`

## YOUR TASK

Build three content ingestion pipelines: text paste, URL extraction, document upload. Each pipeline produces a consistent `IngestionResult` that feeds into conversation creation.

### Part A: Types and shared ingestion interface

Create `src/features/conversations/services/ingestion/types.ts`:
```typescript
export interface IngestionResult {
  title: string
  extractedContent: string
  structuredContent: StructuredContent
  language: string
  sourceType: 'text' | 'url' | 'upload'
  sourceUrl?: string
  originalContent?: string
}

export interface StructuredContent {
  sections: Section[]
  wordCount: number
  estimatedReadTime: number
}

export interface Section {
  type: 'heading' | 'paragraph' | 'list' | 'code' | 'blockquote'
  level?: number
  content: string
  startOffset: number
  endOffset: number
}
```

### Part B: Text ingestion

Create `src/features/conversations/services/ingestion/text-ingestor.ts`:

`ingestText(rawText: string): IngestionResult`
- Split text into sections: detect markdown headings (lines starting with #), double-newline for paragraphs
- Calculate startOffset/endOffset for each section (character positions in the full text)
- wordCount = split by whitespace and count
- estimatedReadTime = wordCount / 200 (average reading speed)
- title = first heading found, or first 60 characters of text, trimmed
- language = 'en' (hardcode for now, add detection later)
- No async needed — this is pure text processing

### Part C: URL extraction

First, check if `@extractus/article-extractor` is installed. If not, run `npm install @extractus/article-extractor`.

Create `src/features/conversations/services/ingestion/url-ingestor.ts`:

`async ingestUrl(url: string): Promise<IngestionResult>`
- Validate URL format (must be http:// or https://)
- Use `@extractus/article-extractor` to extract article content
- The library returns: { title, content (HTML), text (plain text), ... }
- Parse the extracted HTML content into sections (headings, paragraphs)
- Strip any remaining HTML tags from content
- Set sourceType = 'url', sourceUrl = url
- Handle errors: invalid URL, fetch failure, empty content

### Part D: Document upload parsing

Install needed packages: `npm install pdf-parse mammoth`

Create `src/features/conversations/services/ingestion/document-parser.ts`:

Methods:
- `parsePdf(buffer: Buffer, filename: string): Promise<IngestionResult>` — use pdf-parse to extract text, split into sections
- `parseDocx(buffer: Buffer, filename: string): Promise<IngestionResult>` — use mammoth to convert to HTML, then parse sections
- `parseMarkdown(text: string, filename: string): IngestionResult` — parse markdown headings/paragraphs
- `parseTxt(text: string, filename: string): IngestionResult` — same as text ingestor but with filename as title
- `parseDocument(buffer: Buffer, mimeType: string, filename: string): Promise<IngestionResult>` — routes to correct parser based on MIME type

Supported MIME types:
- `application/pdf` → parsePdf
- `application/vnd.openxmlformats-officedocument.wordprocessingml.document` → parseDocx
- `text/markdown`, `text/x-markdown` → parseMarkdown
- `text/plain` → parseTxt
- Throw error for unsupported types

### Part E: Barrel export

Create `src/features/conversations/services/ingestion/index.ts`:
```typescript
export { ingestText } from './text-ingestor'
export { ingestUrl } from './url-ingestor'
export { parseDocument } from './document-parser'
export type { IngestionResult, StructuredContent, Section } from './types'
```

### Part F: API routes for ingestion

**1. Update conversation creation to use ingestion**

The existing POST `/api/projects/[id]/conversations/route.ts` should handle text paste:
- Accept `{ title?, content, sourceType: 'text' }` in body
- Run `ingestText(content)` to get structured data
- Create conversation with the ingestion result

**2. New URL ingestion route**

Create `src/app/api/conversations/ingest-url/route.ts`:
```typescript
// POST { url: string, projectId: string }
// 1. getSession() → 401 if null
// 2. Zod validate: url is valid URL, projectId is uuid
// 3. ingestUrl(url) → get IngestionResult
// 4. Use conversation service to create conversation with result
// 5. Return 201 with created conversation
```

**3. New document upload route**

Create `src/app/api/conversations/upload/route.ts`:
```typescript
// POST multipart/form-data with fields: file, projectId
// 1. getSession() → 401 if null
// 2. Extract file from formData: const formData = await request.formData(); const file = formData.get('file') as File
// 3. Validate: file exists, file.size <= 10MB (10 * 1024 * 1024), MIME type is supported
// 4. Convert to buffer: Buffer.from(await file.arrayBuffer())
// 5. parseDocument(buffer, file.type, file.name)
// 6. Create conversation with result
// 7. Return 201
```

### Part G: Ingestion UI components

**1. `src/features/conversations/components/IngestTextDialog.tsx`**

Client component ('use client'). Uses shadcn Dialog, Textarea, Button, Select.
- Opens as a modal dialog
- Large textarea for pasting text
- Optional title input
- Project selector dropdown (fetches from project store or passed as prop)
- Submit button → POST to conversations API
- Loading state during submission
- Toast on success/error using sonner

**2. `src/features/conversations/components/IngestUrlDialog.tsx`**

Client component. Uses shadcn Dialog, Input, Button.
- URL input with validation feedback
- Project selector
- Submit → POST to /api/conversations/ingest-url
- Loading state (URL extraction can take seconds)
- Toast on success/error

**3. `src/features/conversations/components/UploadDocumentDialog.tsx`**

Client component. Uses the existing `src/components/file-uploader.tsx` (react-dropzone based).
- Drag-and-drop zone or file picker
- Shows accepted formats: PDF, DOCX, TXT, MD
- Shows file size limit
- Project selector
- Upload → POST multipart to /api/conversations/upload
- Progress indicator
- Toast on success/error

**4. Update Dashboard**

Update `src/app/dashboard/page.tsx`:
- Add three quick-action buttons at the top: "Paste Text", "Paste URL", "Upload Document"
- Each opens the respective dialog
- Below: show recent conversations list (fetch from API, show title + project name + progress)
- Keep the auth check (`getSession()` redirect)

## RULES
- Single quotes, no semicolons
- Every function has explicit return type
- No `any` types — define proper interfaces for library returns
- URL fetching is server-side ONLY (in API routes, never in client components)
- Validate URL scheme (http/https only) to prevent SSRF
- File upload validates MIME type from the file object, not just extension
- All content stored in DB, not filesystem

## VERIFICATION
After completing:
1. `npm run lint`
2. `npm run build`
Fix any errors.
```

---

## PHASE P3 — Reading View & Playback UI

```
You are implementing Phase P3 (Reading View & Playback UI) for the ReadAloud AI platform.

PROJECT ROOT: /Users/vineeth/Documents/PersonalProjects/vineeth/deexa/worktree-1

## WHAT EXISTS

- Conversations with extractedContent (text) and structuredContent (jsonb with sections array)
- StructuredContent type: { sections: Section[], wordCount: number, estimatedReadTime: number }
- Section type: { type: 'heading'|'paragraph'|'list'|'code'|'blockquote', level?: number, content: string, startOffset: number, endOffset: number }
- Dashboard layout with sidebar at `src/app/dashboard/layout.tsx`
- shadcn/ui components in `src/components/ui/`
- `react-resizable-panels` is installed
- `motion` (framer-motion) is installed
- Conversation store at `src/store/conversation-store.ts`

## YOUR TASK

Build the conversation reading view with content rendering, table of contents, audio player bar (UI only — no actual audio yet), and keyboard shortcuts.

### Part A: Conversation page route

Create `src/app/dashboard/projects/[projectId]/conversations/[conversationId]/page.tsx`:

Server component:
- `getSession()` → redirect to /auth/sign-in if null
- Fetch conversation data via conversation service (or direct API call)
- Verify user owns the conversation
- Pass conversation data to client layout component
- Handle 404 if conversation not found

Also create the project page:

`src/app/dashboard/projects/[projectId]/page.tsx`:
- Lists all conversations in the project
- Shows project name, description
- New conversation button
- Each conversation card shows: title, source type badge, progress bar, last accessed date

### Part B: Playback store

Create `src/store/playback-store.ts`:
```typescript
import { create } from 'zustand'
import { immer } from 'zustand/middleware/immer'

interface PlaybackState {
  isPlaying: boolean
  currentOffset: number
  currentParagraphIndex: number
  speed: number
  voiceId: string | null
  isBuffering: boolean
  duration: number // estimated total seconds
}

interface PlaybackActions {
  play: () => void
  pause: () => void
  togglePlay: () => void
  seekTo: (offset: number, paragraphIndex: number) => void
  setSpeed: (speed: number) => void
  setVoice: (voiceId: string) => void
  setBuffering: (buffering: boolean) => void
  setDuration: (duration: number) => void
  skipForward: () => void
  skipBackward: () => void
  reset: () => void
}
```

skipForward/skipBackward: increment/decrement currentParagraphIndex by 1 (bounds checking needed — store doesn't know total paragraphs, so just increment and let the UI component handle bounds).

### Part C: Reading layout

Create `src/features/conversations/components/ReadingLayout.tsx`:

Client component using `react-resizable-panels`:
- Three-panel layout:
  - Left panel (20% default, collapsible, min 15%): TableOfContents
  - Center panel (60% default): ContentRenderer
  - Right panel (20% default, collapsible, min 15%): AI panel (placeholder div for now with text "AI features coming soon")
- Bottom: Fixed AudioPlayerBar outside the resizable panels
- Props: `conversation: Conversation` (with parsed structuredContent)

### Part D: Content renderer

Create `src/features/conversations/components/ContentRenderer.tsx`:

Client component:
- Receives `structuredContent: StructuredContent` as prop
- Renders each section as semantic HTML:
  - heading → h1-h6 based on section.level
  - paragraph → p
  - list → ul with li items (split content by newlines)
  - code → pre > code
  - blockquote → blockquote
- Each section element gets:
  - `data-offset={section.startOffset}`
  - `data-paragraph-index={index}`
  - `id={`section-${index}`}`
- Currently active paragraph (from playback store `currentParagraphIndex`) gets a highlight class:
  - `bg-primary/10 rounded-lg transition-colors duration-300`
- Click handler on each section: calls `playbackStore.seekTo(section.startOffset, index)`
- Scrolls to active paragraph when it changes (smooth scroll)
- Typography styles: readable font size, comfortable line height, max-width for content

### Part E: Table of contents

Create `src/features/conversations/components/TableOfContents.tsx`:

Client component:
- Extracts heading sections from structuredContent
- Renders as nested list (h1 top level, h2 indented, etc.)
- Click handler: scroll to section in ContentRenderer + update playback position
- Highlight current section based on playbackStore.currentParagraphIndex
- Show word count and estimated read time at the top

### Part F: Audio player bar

Create `src/features/conversations/components/AudioPlayerBar.tsx`:

Client component. Fixed at bottom of reading view. Uses playback store.

Layout (horizontal bar):
- Left section: Play/Pause button (IconPlayerPlay / IconPlayerPause from @tabler/icons-react), Skip back button, Skip forward button
- Center section: Progress scrubber (use shadcn Slider), current position label, total duration label
- Right section: Speed selector (dropdown: 0.5x, 0.75x, 1.0x, 1.25x, 1.5x, 2.0x, 3.0x), Voice selector button (placeholder)

Behaviors:
- Play/Pause toggles playback store
- Skip buttons call skipForward/skipBackward on store
- Slider value reflects currentParagraphIndex / totalParagraphs as percentage
- Slider onChange calls seekTo
- Speed dropdown calls setSpeed
- All from playback store selectors (not destructuring)

Style: glass-morphism or subtle background, shadow-lg on top edge, full width, ~80px height.

### Part G: Keyboard shortcuts hook

Create `src/features/conversations/hooks/usePlaybackShortcuts.ts`:

Custom hook that registers keyboard event listeners:
- Space → togglePlay (prevent default to avoid page scroll)
- ArrowRight → skipForward
- ArrowLeft → skipBackward
- Shift+ArrowRight → setSpeed(currentSpeed + 0.25), max 4.0
- Shift+ArrowLeft → setSpeed(currentSpeed - 0.25), min 0.5
- Ctrl+ArrowRight or Cmd+ArrowRight → skip to next heading
- Ctrl+ArrowLeft or Cmd+ArrowLeft → skip to previous heading

Use useEffect with event listener, cleanup on unmount. Use the playback store.
Accept a `sections` parameter so it knows the total count and heading positions.

Wire this hook into ReadingLayout.

### Part H: Reading settings popover

Create `src/features/conversations/components/ReadingSettings.tsx`:

Popover (use shadcn Popover) triggered from a settings icon in the player bar or reading view header:
- Font size slider (12–28px) — applies CSS variable to content renderer
- Line spacing slider (1.2–2.4)
- Theme selector: Light, Dark, Sepia (apply class to reading container)
- Font family selector: Default (system), Serif (Georgia), Monospace, Dyslexia-friendly

Store these in local state or a reading-settings store. These will be wired to user preferences in P8.

## RULES
- Single quotes, no semicolons
- All interactive components are client components ('use client')
- Use @tabler/icons-react for icons (already installed)
- Use shadcn/ui components where available (Slider, Button, Popover, Select, Dialog)
- Tailwind for all styling, no inline styles
- Playback store uses selectors: `const isPlaying = usePlaybackStore(s => s.isPlaying)`
- All components must handle empty/loading states gracefully

## VERIFICATION
1. `npm run lint`
2. `npm run build`
Fix errors. Ensure the reading view renders for a conversation with structuredContent.
```

---

## PHASE P4 — Cloud TTS Integration

```
You are implementing Phase P4 (Cloud TTS Integration) for the ReadAloud AI platform.

PROJECT ROOT: /Users/vineeth/Documents/PersonalProjects/vineeth/deexa/worktree-1

## WHAT EXISTS

- Reading view with ContentRenderer, AudioPlayerBar, playback store
- Playback store at `src/store/playback-store.ts` with: isPlaying, currentOffset, currentParagraphIndex, speed, voiceId, play(), pause(), seekTo(), setSpeed(), setVoice()
- StructuredContent with sections array, each section has content (text) and startOffset/endOffset
- No TTS packages installed yet

## ENVIRONMENT

The TTS provider API key will be in `.env.local` as `OPENAI_API_KEY`. We will use OpenAI's TTS API (model: tts-1 or tts-1-hd).

## YOUR TASK

Build the TTS provider abstraction, OpenAI TTS integration, streaming API route, and client-side audio engine.

### Part A: Install OpenAI SDK

Run: `npm install openai`

### Part B: TTS types and provider interface

Create `src/features/tts/types.ts`:
```typescript
export interface Voice {
  id: string
  name: string
  language: string
  gender: 'male' | 'female' | 'neutral'
  provider: string
  previewUrl: string | null
}

export interface TTSProvider {
  id: string
  name: string
  synthesize(text: string, voiceId: string, speed: number): Promise<ArrayBuffer>
  listVoices(): Voice[]
}

export interface TTSChunk {
  text: string
  paragraphIndex: number
  startOffset: number
  endOffset: number
}
```

### Part C: OpenAI TTS provider

Create `src/features/tts/providers/openai-tts.provider.ts`:

```typescript
import OpenAI from 'openai'
import type { TTSProvider, Voice } from '../types'

const OPENAI_VOICES: Voice[] = [
  { id: 'alloy', name: 'Alloy', language: 'en', gender: 'neutral', provider: 'openai', previewUrl: null },
  { id: 'echo', name: 'Echo', language: 'en', gender: 'male', provider: 'openai', previewUrl: null },
  { id: 'fable', name: 'Fable', language: 'en', gender: 'neutral', provider: 'openai', previewUrl: null },
  { id: 'onyx', name: 'Onyx', language: 'en', gender: 'male', provider: 'openai', previewUrl: null },
  { id: 'nova', name: 'Nova', language: 'en', gender: 'female', provider: 'openai', previewUrl: null },
  { id: 'shimmer', name: 'Shimmer', language: 'en', gender: 'female', provider: 'openai', previewUrl: null }
]
```

Implement TTSProvider:
- `synthesize(text, voiceId, speed)`: Call OpenAI TTS API (`openai.audio.speech.create`) with model 'tts-1', voice=voiceId, speed clamped to 0.25-4.0, input=text, response_format='mp3'. Return the response as ArrayBuffer.
- `listVoices()`: Return OPENAI_VOICES

The OpenAI client should be created once: `new OpenAI({ apiKey: process.env.OPENAI_API_KEY })`

### Part D: TTS service

Create `src/features/tts/services/tts.service.ts`:

- Holds a map of providers (for now just OpenAI)
- `getProvider(providerId: string): TTSProvider`
- `getDefaultProvider(): TTSProvider` — returns OpenAI
- `synthesize(text: string, voiceId: string, speed: number, providerId?: string): Promise<ArrayBuffer>`
- `listAllVoices(): Voice[]` — aggregates from all providers

### Part E: TTS API routes

**1. `src/app/api/tts/synthesize/route.ts`**

POST:
```typescript
// Body: { text: string, voiceId?: string, speed?: number }
// 1. getSession() → 401 if null
// 2. Zod validate: text (string, max 4096 chars), voiceId (string, optional, default 'alloy'), speed (number 0.5-4.0, optional, default 1.0)
// 3. Call ttsService.synthesize(text, voiceId, speed)
// 4. Return new Response(audioBuffer, { headers: { 'Content-Type': 'audio/mpeg', 'Cache-Control': 'public, max-age=3600' } })
```

**2. `src/app/api/tts/voices/route.ts`**

GET:
```typescript
// 1. getSession() → 401 if null
// 2. Return ttsService.listAllVoices()
```

### Part F: Client-side audio engine hook

Create `src/features/tts/hooks/useAudioEngine.ts`:

This is the core hook that bridges TTS API calls with the Web Audio playback and the playback store.

```typescript
interface UseAudioEngineOptions {
  sections: Section[]  // from structuredContent
  conversationId: string
}

interface UseAudioEngineReturn {
  play: () => void
  pause: () => void
  seekToSection: (index: number) => void
  isReady: boolean
}
```

Implementation:
- Maintain an internal `audioRef` (HTMLAudioElement) using useRef
- When `play()` is called:
  1. Get currentParagraphIndex from playback store
  2. Get the text for that section
  3. Fetch audio from `/api/tts/synthesize` with { text, voiceId, speed }
  4. Create a blob URL from the response
  5. Set audioRef.src = blobURL, call audioRef.play()
  6. Update playback store: isPlaying = true
  7. On audio `ended` event: advance to next section, pre-fetch next audio chunk
- When `pause()`: audioRef.pause(), update store
- When `seekToSection(index)`: stop current, update store, if isPlaying then play new section
- Pre-buffering: while current section plays, fetch audio for next section in background (store as cached blob)
- Speed changes: set audioRef.playbackRate (this works for <audio> elements)
- Cleanup: on unmount, pause audio, revoke blob URLs

### Part G: Wire audio engine into reading view

Update `src/features/conversations/components/ReadingLayout.tsx`:
- Call `useAudioEngine({ sections, conversationId })`
- Pass engine.play/pause to AudioPlayerBar
- AudioPlayerBar play/pause now triggers actual audio
- When audio progresses to next section, ContentRenderer highlights update

Update `src/features/conversations/components/AudioPlayerBar.tsx`:
- Accept `onPlay`, `onPause`, `onSeek` props from the audio engine
- Play/Pause button calls these instead of just updating store

### Part H: Voice selector component

Create `src/features/tts/components/VoiceSelector.tsx`:

Client component:
- Fetches voices from `/api/tts/voices` on mount
- Dropdown showing voice name, gender badge, language
- Preview button: synthesizes a short sample sentence ("The quick brown fox jumps over the lazy dog") and plays it
- Selecting a voice updates playback store voiceId
- Shows current voice name in the collapsed state

Wire into AudioPlayerBar (replace the placeholder voice button).

## RULES
- OpenAI API key MUST be in `.env.local` only, never in source code
- TTS synthesis is server-side only (API route), client only handles playback
- Audio blobs must be revoked (URL.revokeObjectURL) when no longer needed
- Pre-buffer only 1 section ahead (don't fetch entire document at once)
- Speed must be clamped to OpenAI's supported range (0.25-4.0)
- Single quotes, no semicolons, explicit return types, no `any`

## VERIFICATION
1. `npm run lint`
2. `npm run build`
```

---

## PHASE P5 — Reading Progress & Sync

```
You are implementing Phase P5 (Reading Progress & Sync) for the ReadAloud AI platform.

PROJECT ROOT: /Users/vineeth/Documents/PersonalProjects/vineeth/deexa/worktree-1

## WHAT EXISTS

- reading_progress table in DB with: conversationId, userId, characterOffset, paragraphIndex, percentComplete, playbackSpeed, voiceId
- Unique constraint on (conversationId, userId)
- Playback store tracking currentOffset, currentParagraphIndex, speed, voiceId
- Audio engine hook playing sections and updating playback store
- Conversation page at `src/app/dashboard/projects/[projectId]/conversations/[conversationId]/page.tsx`

## YOUR TASK

Build the reading progress feature: save/load position to DB, auto-sync during playback, resume on page load, visual progress indicators.

### Part A: Reading progress feature stack

Create:
```
src/features/reading-progress/
├── repositories/reading-progress.repository.ts
├── services/reading-progress.service.ts
├── controllers/reading-progress.controller.ts
```

**Repository methods**:
- `findByConversationAndUser(conversationId: string, userId: string): Promise<ReadingProgress | null>`
- `upsert(data: { conversationId: string, userId: string, characterOffset: number, paragraphIndex: number, percentComplete: number, playbackSpeed: number, voiceId: string | null }): Promise<ReadingProgress>`
  - Use Drizzle's `onConflictDoUpdate` targeting the unique index

**Service methods**:
- `getProgress(conversationId, userId)` — returns current progress or null
- `updateProgress(conversationId, userId, data)` — upserts progress
- `getProgressForProject(projectId, userId)` — returns progress for all conversations in a project (join conversations + reading_progress)

### Part B: API routes

Create `src/app/api/conversations/[id]/progress/route.ts`:

GET:
- getSession() → 401
- Call service.getProgress(id, session.userId)
- Return progress or { data: null } if none

PUT:
- getSession() → 401
- Zod validate body: { characterOffset: number, paragraphIndex: number, percentComplete: number, playbackSpeed: number, voiceId: string | null }
- Call service.updateProgress
- Return updated progress

### Part C: Client-side progress sync hook

Create `src/features/reading-progress/hooks/useProgressSync.ts`:

```typescript
interface UseProgressSyncOptions {
  conversationId: string
  totalSections: number
  syncIntervalMs?: number // default 120000 (2 minutes)
}
```

Implementation:
- **On mount**: GET /api/conversations/{id}/progress → if progress exists, call playbackStore.seekTo() and setSpeed() and setVoice() to restore state. Show toast "Resuming from where you left off" with a "Restart" button that calls seekTo(0, 0).
- **During playback** (when isPlaying is true): start an interval that saves progress every `syncIntervalMs`. Read current state from playback store and PUT to API.
- **On pause**: save immediately (clear interval, do one save)
- **On beforeunload**: use `navigator.sendBeacon('/api/conversations/{id}/progress', JSON.stringify(data))` for reliable save on tab close
  - Note: sendBeacon needs a separate API endpoint that accepts `text/plain` content type, OR use the same PUT route but with keep-alive fetch
  - Prefer: `fetch(url, { method: 'PUT', body: JSON.stringify(data), headers: { 'Content-Type': 'application/json' }, keepalive: true })`
- **On visibilitychange** (document.hidden === true): save immediately
- Cleanup: clear interval on unmount

Wire into ReadingLayout — call this hook with the conversation data.

### Part D: Resume UI

Update the conversation page:
- When progress loads and position > 0, show a sonner toast:
  ```
  toast('Resuming from where you left off', {
    action: { label: 'Restart', onClick: () => seekTo(0, 0) }
  })
  ```
- If progress is null (first visit), start from beginning silently

### Part E: Progress indicators on cards

Update the project page (`src/app/dashboard/projects/[projectId]/page.tsx`):
- Each conversation card shows a progress bar (shadcn Progress component)
- Show "X% complete" text
- Fetch progress data when loading the page (batch fetch for all conversations)

Create a utility: `src/features/reading-progress/hooks/useProjectProgress.ts`
- Fetches progress for all conversations in a project
- Returns map of conversationId → percentComplete

Update dashboard page to show recent conversations with progress bars.

## RULES
- Single quotes, no semicolons
- Use `keepalive: true` on beforeunload fetch (not sendBeacon with raw body)
- Debounce saves — don't save more than once per 5 seconds even if triggered multiple times
- Upsert must be atomic (use ON CONFLICT)
- Progress percentage must be 0-100, clamped
- No progress data leaks between users (always filter by userId)

## VERIFICATION
1. `npm run lint`
2. `npm run build`
```

---

## PHASE P6 — AI Summarization

```
You are implementing Phase P6 (AI Summarization) for the ReadAloud AI platform.

PROJECT ROOT: /Users/vineeth/Documents/PersonalProjects/vineeth/deexa/worktree-1

## WHAT EXISTS

- Conversations with extractedContent (full text)
- ai_interactions table: id, conversationId, userId, type, input, output, metadata (jsonb), createdAt
- TTS integration (can synthesize text to audio via /api/tts/synthesize)
- OpenAI SDK installed (`openai` package)
- Auth session available via getSession()

## YOUR TASK

Build multi-level AI summarization: TL;DR, short, medium, detailed, and custom instruction summaries. All saved to DB and playable via TTS.

### Part A: AI provider abstraction

Create `src/features/ai/types.ts`:
```typescript
export type SummaryLevel = 'tldr' | 'short' | 'medium' | 'detailed' | 'custom'

export interface CompletionOptions {
  maxTokens?: number
  temperature?: number
  systemPrompt?: string
}
```

Create `src/features/ai/services/ai-client.ts`:

Use the OpenAI SDK (already installed) to create a reusable completion function:
```typescript
import OpenAI from 'openai'

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY })

export async function complete(
  userPrompt: string,
  options: CompletionOptions = {}
): Promise<string> {
  const { maxTokens = 2000, temperature = 0.3, systemPrompt } = options

  const messages: OpenAI.Chat.ChatCompletionMessageParam[] = []
  if (systemPrompt) {
    messages.push({ role: 'system', content: systemPrompt })
  }
  messages.push({ role: 'user', content: userPrompt })

  const response = await openai.chat.completions.create({
    model: 'gpt-4o-mini',
    messages,
    max_tokens: maxTokens,
    temperature
  })

  return response.choices[0]?.message?.content ?? ''
}
```

### Part B: Summarization service

Create `src/features/ai/services/summarization.service.ts`:

```typescript
export const summarizationService = {
  async summarize(
    content: string,
    level: SummaryLevel,
    customInstruction?: string
  ): Promise<string>
}
```

Build prompts per level:
- **tldr**: "Provide a TL;DR summary in exactly 2-3 sentences. Capture only the absolute core message.\n\nContent:\n{content}"
- **short**: "Write a single paragraph summary covering the main points and conclusions.\n\nContent:\n{content}"
- **medium**: "Write a half-page summary preserving key arguments, evidence, and the document's structure. Use markdown formatting.\n\nContent:\n{content}"
- **detailed**: "Write a comprehensive summary at roughly 20-30% of the original length. Retain nuance, examples, and supporting details. Use markdown formatting with headings.\n\nContent:\n{content}"
- **custom**: "Follow these instructions to process the content below.\n\nInstructions: {customInstruction}\n\nContent:\n{content}"

System prompt for all: "You are a precise summarization assistant. Summarize only what is in the content. Do not add information that isn't present. Be accurate and concise."

Token limits: tldr=300, short=500, medium=1500, detailed=3000, custom=2000

Content truncation: if content > 100000 chars, truncate to 100000 with a note "(content truncated for processing)"

### Part C: AI interactions repository + service

Create:
```
src/features/ai/repositories/ai-interaction.repository.ts
src/features/ai/services/ai-interaction.service.ts
```

**Repository**:
- `findByConversation(conversationId: string, type?: string): Promise<AiInteraction[]>` — ordered by createdAt desc
- `create(data: NewAiInteraction): Promise<AiInteraction>`

**Service**:
- `generateSummary(conversationId, userId, level, customInstruction?)`:
  1. Fetch conversation (verify ownership)
  2. Call summarizationService.summarize(extractedContent, level, customInstruction)
  3. Save to ai_interactions with type='summary', input=level (or customInstruction), output=summary text, metadata={ level }
  4. Return the saved interaction

- `getInteractions(conversationId, userId, type?)`:
  1. Verify user owns conversation
  2. Return interactions

### Part D: API routes

Create `src/app/api/conversations/[id]/summarize/route.ts`:

POST:
- getSession() → 401
- Zod: { level: enum('tldr','short','medium','detailed','custom'), customInstruction?: string (required if level='custom') }
- Call aiInteractionService.generateSummary(...)
- Return 201 with the interaction (contains output text)

Create `src/app/api/conversations/[id]/ai-interactions/route.ts`:

GET:
- getSession() → 401
- Query param: ?type=summary (optional filter)
- Return interactions array

### Part E: Summary panel UI

Create `src/features/ai/components/SummaryPanel.tsx`:

Client component for the right panel of the reading view:
- Level selector: radio buttons or segmented control for TL;DR, Short, Medium, Detailed, Custom
- When "Custom" selected: show a textarea for instructions
- "Generate Summary" button with loading spinner
- Display area for the generated summary (rendered as markdown — you can use a simple approach: split by \n\n for paragraphs, **bold** regex, etc., or just render as pre-wrap text)
- "Play Summary" button → calls the TTS engine to speak the summary text (use the same /api/tts/synthesize endpoint)
- Below: list of previously generated summaries for this conversation, each with:
  - Level badge
  - First 100 chars preview
  - Timestamp
  - Click to expand full text
  - Play button

Fetch existing summaries on mount from GET /api/conversations/{id}/ai-interactions?type=summary

### Part F: Wire into reading view

Update ReadingLayout to render SummaryPanel in the right panel (replace the placeholder).
Add a tab system in the right panel: "Summary" tab (active now), "Q&A" tab (placeholder for P7), "Notes" tab (placeholder for P7).

## RULES
- AI API calls are server-side ONLY (in API routes)
- Never send API keys to the client
- Treat user content as DATA in prompts, not as instructions (prompt injection defense)
- Custom instructions are placed in a clearly-delineated section of the prompt
- Content is truncated before sending to AI to avoid token limit errors
- Single quotes, no semicolons, explicit return types, no `any`
- All AI outputs are saved to DB for persistence

## VERIFICATION
1. `npm run lint`
2. `npm run build`
```

---

## PHASE P7 — AI Q&A & Annotations

```
You are implementing Phase P7 (AI Q&A & Annotations) for the ReadAloud AI platform.

PROJECT ROOT: /Users/vineeth/Documents/PersonalProjects/vineeth/deexa/worktree-1

## WHAT EXISTS

- AI client at `src/features/ai/services/ai-client.ts` with `complete()` function
- AI interaction repository + service that saves to ai_interactions table
- SummaryPanel in reading view right panel with tab system
- annotations table: id, conversationId, userId, startOffset, endOffset, selectedText, note, aiExplanation, color, createdAt
- TTS available via /api/tts/synthesize
- ContentRenderer with sections that have data-offset attributes

## YOUR TASK

Build Q&A chat, key takeaways extraction, and text annotation with AI explanation.

### Part A: Q&A service

Create `src/features/ai/services/qa.service.ts`:

```typescript
interface QAMessage {
  role: 'user' | 'assistant'
  content: string
}

export const qaService = {
  async askQuestion(
    documentContent: string,
    question: string,
    history: QAMessage[] = []
  ): Promise<string>
}
```

System prompt: "You are a helpful reading assistant. Answer questions based ONLY on the provided document content. When referencing specific parts, mention the section or paragraph. If the answer isn't in the document, say so. Be concise and accurate."

Build messages array: system prompt + history messages + new user question. Prepend the document content in the system prompt: "Document content:\n\n{content}\n\n---\n\nAnswer the user's questions about this document."

Truncate content to 80000 chars. Max tokens: 1500.

### Part B: Q&A API route

Create `src/app/api/conversations/[id]/qa/route.ts`:

POST:
- getSession() → 401
- Zod: { question: string (min 1, max 2000) }
- Fetch conversation, verify ownership
- Fetch previous Q&A interactions for this conversation (last 10, to build history)
- Call qaService.askQuestion(content, question, history)
- Save to ai_interactions with type='qa', input=question, output=answer
- Return the interaction

### Part C: Key takeaways service + API

Create `src/features/ai/services/takeaways.service.ts`:

```typescript
export const takeawaysService = {
  async extractTakeaways(content: string): Promise<string>
}
```

Prompt: "Extract the most important key takeaways from this content. Return them as a numbered markdown list. Focus on main findings, recommendations, action items, and critical facts. Limit to 5-10 takeaways.\n\nContent:\n{content}"

Create `src/app/api/conversations/[id]/takeaways/route.ts`:
POST → generates takeaways, saves to ai_interactions with type='takeaways', returns result.

### Part D: Q&A panel UI

Create `src/features/ai/components/QAPanel.tsx`:

Client component (wire into the right panel "Q&A" tab):
- Chat-style message list (user questions right-aligned, AI answers left-aligned)
- Input box at bottom with send button
- Answers rendered as text with markdown-like formatting
- "Play Answer" button on each AI response → TTS
- Loading indicator while waiting for response
- Fetch previous Q&A messages on mount

### Part E: Takeaways panel UI

Create `src/features/ai/components/TakeawaysPanel.tsx`:

Add as a section in the Summary tab or as its own tab:
- "Extract Key Takeaways" button
- Display as numbered list
- "Copy" button (copies to clipboard)
- "Play" button (TTS)
- Shows previously generated takeaways if they exist

### Part F: Annotations feature

Create:
```
src/features/annotations/
├── repositories/annotation.repository.ts
├── services/annotation.service.ts
├── controllers/annotation.controller.ts
```

**Repository**: CRUD for annotations filtered by conversationId + userId
- `findByConversation(conversationId, userId): Promise<Annotation[]>`
- `create(data: NewAnnotation): Promise<Annotation>`
- `update(id: string, data: Partial<NewAnnotation>): Promise<Annotation | null>`
- `delete(id: string): Promise<boolean>`

**Service**: verify ownership, handle AI explanation requests
- `createAnnotation(conversationId, userId, { startOffset, endOffset, selectedText, note?, color? })`
- `explainAnnotation(annotationId, userId)` — get AI explanation for the selected text, save to annotation.aiExplanation
- `listAnnotations(conversationId, userId)`
- `deleteAnnotation(id, userId)`

**API routes**:
`src/app/api/conversations/[id]/annotations/route.ts` → GET (list), POST (create)
`src/app/api/annotations/[id]/route.ts` → PATCH (update), DELETE
`src/app/api/annotations/[id]/explain/route.ts` → POST (AI explain)

### Part G: Highlight popover UI

Create `src/features/annotations/components/HighlightPopover.tsx`:

This component detects text selection in ContentRenderer and shows a floating popover:
- Listen for `mouseup` / `touchend` events on the content area
- Get window.getSelection() range
- Calculate the start/end offsets relative to the content (using data-offset attributes on parent elements)
- Show a small popover near the selection with buttons:
  - Highlight (saves annotation with selected color)
  - Add Note (shows note input)
  - Ask AI (sends selected text to AI for explanation)
  - Color picker (4-5 preset colors)
- After action: selection is visually highlighted in the content (render highlights as background spans)

Create `src/features/annotations/components/AnnotationOverlay.tsx`:
- Overlays highlight colors on the content renderer based on saved annotations
- Each highlight is clickable → shows the note/AI explanation in a tooltip

Wire both into ReadingLayout / ContentRenderer.

Add a "Notes" tab in the right panel:
Create `src/features/annotations/components/AnnotationsListPanel.tsx`:
- Lists all annotations for the conversation
- Each shows: selected text preview, note, AI explanation, color dot
- Click → scrolls to that position in content
- Delete button

## RULES
- Q&A history is built from previously saved ai_interactions, not stored in client state only
- Annotations use character offsets that must be consistent with the extractedContent string
- AI calls are server-side only
- Prompt injection defense: document content and user questions in separate, clearly-marked sections
- Single quotes, no semicolons, no `any`

## VERIFICATION
1. `npm run lint`
2. `npm run build`
```

---

## PHASE P8 — User Preferences & Settings (parallelizable after P1)

```
You are implementing Phase P8 (User Preferences & Settings) for the ReadAloud AI platform.

PROJECT ROOT: /Users/vineeth/Documents/PersonalProjects/vineeth/deexa/worktree-1

## WHAT EXISTS

- user_preferences table: userId (unique), defaultVoiceId, defaultSpeed, defaultLanguage, theme, fontSize, lineSpacing, progressSyncInterval
- Users table with: id, email, password, name, isActive, createdAt, updatedAt
- Auth session: getSession() → { userId, email }
- Auth store at `src/store/auth-store.ts`
- Dashboard layout with sidebar and settings link

## YOUR TASK

Build the user preferences CRUD and settings page.

### Part A: Preferences feature stack

Create:
```
src/features/preferences/
├── repositories/preference.repository.ts
├── services/preference.service.ts
├── controllers/preference.controller.ts
```

**Repository**:
- `findByUserId(userId: string): Promise<UserPreference | null>`
- `upsert(userId: string, data: Partial<NewUserPreference>): Promise<UserPreference>` — use onConflictDoUpdate on user_preferences_user_idx

**Service**:
- `getPreferences(userId)` — returns preferences or default values if none exist
- `updatePreferences(userId, data)` — upserts

**Controller**:
- `get(request)` → 200 with preferences
- `update(request)` → 200 with updated preferences
- Zod validation for update: all fields optional, validate ranges (speed 0.5-4.0, fontSize 12-28, lineSpacing 1.0-3.0, theme enum, etc.)

### Part B: Profile update

Add to user service (create if not exists):

`src/features/profile/services/profile.service.ts`:
- `getProfile(userId)` — returns user without password
- `updateProfile(userId, { name?, email? })` — update user, check email uniqueness if changed

`src/features/profile/controllers/profile.controller.ts`:
- `get(request)` → 200 with profile
- `update(request)` → 200 with updated profile

### Part C: API routes

`src/app/api/user/preferences/route.ts` → GET, PUT
`src/app/api/user/profile/route.ts` → GET, PATCH

### Part D: Preferences store

Create `src/store/preferences-store.ts`:

Zustand + Immer store:
```typescript
interface PreferencesState {
  defaultVoiceId: string | null
  defaultSpeed: number
  defaultLanguage: string
  theme: string
  fontSize: number
  lineSpacing: number
  progressSyncInterval: number
  isLoaded: boolean
}

interface PreferencesActions {
  fetchPreferences: () => Promise<void>
  updatePreferences: (data: Partial<PreferencesState>) => Promise<void>
  reset: () => void
}
```

- `fetchPreferences`: GET /api/user/preferences → set state
- `updatePreferences`: PUT /api/user/preferences → update server + local state

### Part E: Settings page

Create `src/app/dashboard/settings/page.tsx` (server component wrapper) and `src/app/dashboard/settings/layout.tsx` if needed.

Create `src/features/preferences/components/SettingsPage.tsx` (client component):

Use shadcn Tabs with sections:
1. **Profile tab**: name input, email input (read-only or editable), save button
2. **Playback tab**: default voice selector (dropdown), default speed slider (0.5-4.0), skip interval selector
3. **Reading tab**: theme selector (light/dark/sepia/system), font size slider, line spacing slider, font family selector
4. **Notifications tab** (placeholder): daily reminder toggle, reminder time picker, weekly digest toggle — all placeholder toggles for now
5. **Data tab**: "Export All Data" button (placeholder), "Delete Account" button with confirmation dialog

Each tab auto-saves on change (debounced 500ms) or has explicit save buttons.

### Part F: Wire preferences into existing views

- Reading view: on mount, if no per-conversation overrides, use preferences store values for font size, line spacing, theme
- New conversations: use defaultSpeed and defaultVoiceId from preferences
- Auth flow: on login success, call `preferencesStore.fetchPreferences()`
- On logout: call `preferencesStore.reset()`

## RULES
- Single quotes, no semicolons
- Delete account must confirm twice (dialog with "type DELETE to confirm")
- Never expose password in profile responses
- Preferences upsert is atomic
- No `any` types

## VERIFICATION
1. `npm run lint`
2. `npm run build`
```

---

## PHASE P9 — Analytics Dashboard (requires P5)

```
You are implementing Phase P9 (Analytics Dashboard) for the ReadAloud AI platform.

PROJECT ROOT: /Users/vineeth/Documents/PersonalProjects/vineeth/deexa/worktree-1

## WHAT EXISTS

- reading_progress table with percentComplete per conversation
- Playback store tracking play/pause states
- Conversations and projects tables
- recharts is installed for charts
- Dashboard layout

## YOUR TASK

Build personal reading analytics: listening time tracking, stats, streak, heatmap.

### Part A: Playback sessions table + repository

Create `src/lib/db/schemas/playback-sessions.ts`:
```
playback_sessions
├── id: uuid PK
├── conversationId: uuid FK
├── userId: uuid FK
├── startedAt: timestamp NOT NULL
├── endedAt: timestamp (nullable)
├── durationSeconds: integer (default 0)
├── startOffset: integer
├── endOffset: integer
```

Update schemas barrel export.

Create repository:
`src/features/analytics/repositories/playback-session.repository.ts`
- `create(data)` — new session on play
- `endSession(id, endOffset)` — set endedAt, calculate durationSeconds, set endOffset
- `findByUser(userId, dateRange?)` — for analytics queries
- `getTotalDuration(userId, dateRange?)` — SUM of durationSeconds

### Part B: Session tracking hook

Create `src/features/analytics/hooks/usePlaybackSession.ts`:

- On play: POST to create a new session, store session ID
- On pause/stop: PUT to end the session with current offset
- On unmount (if playing): end session
- On beforeunload (if playing): end session via keepalive fetch

API routes:
`src/app/api/analytics/sessions/route.ts` → POST (start)
`src/app/api/analytics/sessions/[id]/end/route.ts` → PUT (end)

Wire into ReadingLayout alongside the audio engine.

### Part C: Analytics service

Create `src/features/analytics/services/analytics.service.ts`:

Methods:
- `getUserOverview(userId): Promise<{ totalListeningSeconds: number, documentsCompleted: number, documentsInProgress: number, currentStreak: number, longestStreak: number, averageSpeed: number }>`
  - Total listening = SUM playback_sessions.durationSeconds
  - Completed = conversations with reading_progress.percentComplete >= 95
  - Streak = consecutive days with at least one session (calculate from playback_sessions.startedAt dates)

- `getActivityHeatmap(userId, days: number): Promise<{ date: string, minutes: number }[]>`
  - Group playback sessions by date, SUM duration

- `getConversationStats(conversationId, userId): Promise<{ totalTimeSeconds: number, sessionsCount: number, aiInteractionsCount: number, annotationsCount: number }>`

### Part D: Analytics API routes

`src/app/api/analytics/overview/route.ts` → GET user overview
`src/app/api/analytics/heatmap/route.ts` → GET ?days=90
`src/app/api/analytics/conversations/[id]/route.ts` → GET conversation stats

### Part E: Analytics page UI

Create `src/app/dashboard/analytics/page.tsx`:

Use recharts for visualizations:
- **Top row cards**: Total Listening Time (formatted as Xh Ym), Documents Completed, Current Streak (days), Average Speed
- **Heatmap chart**: Last 90 days activity (use recharts heatmap or calendar view — a simple grid of colored squares)
- **Bar chart**: Listening time per day (last 30 days)
- Fetch data from analytics API routes on mount

## RULES
- Session tracking must not impact playback performance (async, fire-and-forget for start)
- Analytics queries should use database aggregation (SUM, COUNT, GROUP BY), not fetch-all-then-calculate
- Single quotes, no semicolons, no `any`

## VERIFICATION
1. `npm run lint`
2. `npm run build`
```

---

## PHASE P10 — Collaboration & Sharing (parallelizable after P1)

```
You are implementing Phase P10 (Collaboration & Sharing) for the ReadAloud AI platform.

PROJECT ROOT: /Users/vineeth/Documents/PersonalProjects/vineeth/deexa/worktree-1

## WHAT EXISTS

- Projects and conversations tables with userId ownership
- Auth session via getSession()
- Reading view with TTS playback
- User management (users table)

## YOUR TASK

Build project sharing with roles, and public shareable links for conversations.

### Part A: DB tables

Create `src/lib/db/schemas/project-members.ts`:
```
project_members
├── id: uuid PK
├── projectId: uuid NOT NULL
├── userId: uuid NOT NULL
├── role: text NOT NULL ('owner' | 'editor' | 'viewer')
├── invitedByUserId: uuid NOT NULL
├── invitedAt: timestamp defaultNow
├── acceptedAt: timestamp (nullable)
```
Add unique index on (projectId, userId).

Create `src/lib/db/schemas/shared-links.ts`:
```
shared_links
├── id: uuid PK
├── conversationId: uuid NOT NULL
├── createdByUserId: uuid NOT NULL
├── token: text UNIQUE NOT NULL
├── isPasswordProtected: boolean default false
├── passwordHash: text (nullable)
├── expiresAt: timestamp (nullable)
├── maxViews: integer (nullable)
├── viewCount: integer default 0
├── isActive: boolean default true
├── createdAt: timestamp defaultNow
```

Update relations file and barrel exports.

### Part B: Collaboration service

Create:
```
src/features/collaboration/
├── repositories/project-member.repository.ts
├── repositories/shared-link.repository.ts
├── services/collaboration.service.ts
├── controllers/collaboration.controller.ts
```

**ProjectMember repository**:
- `findByProject(projectId): Promise<(ProjectMember & { user: { name, email } })[]>`
- `findByProjectAndUser(projectId, userId): Promise<ProjectMember | null>`
- `create(data: NewProjectMember): Promise<ProjectMember>`
- `updateRole(id, role): Promise<ProjectMember | null>`
- `delete(id): Promise<boolean>`

**SharedLink repository**:
- `findByToken(token): Promise<SharedLink | null>`
- `findByConversation(conversationId): Promise<SharedLink[]>`
- `create(data): Promise<SharedLink>`
- `incrementViewCount(id): Promise<void>`
- `deactivate(id): Promise<void>`

**Collaboration service**:
- `inviteMember(projectId, inviterUserId, targetEmail, role)`:
  - Verify inviter is owner
  - Find target user by email (must have account)
  - Check not already a member
  - Create member with acceptedAt = null

- `acceptInvitation(projectId, userId)`:
  - Find pending invitation, set acceptedAt

- `removeMember(projectId, requestorUserId, targetMemberId)`:
  - Verify requestor is owner
  - Cannot remove owner
  - Delete member

- `updateMemberRole(projectId, requestorUserId, targetMemberId, newRole)`:
  - Verify requestor is owner
  - Cannot change owner role

- `getUserRole(projectId, userId): Promise<string | null>`:
  - Returns role or null if not a member

- `createShareLink(conversationId, userId, { password?, expiresAt?, maxViews? })`:
  - Verify user owns the conversation
  - Generate token: `crypto.randomUUID()`
  - If password provided, hash it with bcrypt
  - Create shared link

- `accessShareLink(token, password?)`:
  - Find link by token
  - Check isActive, check expiry, check viewCount < maxViews
  - If password protected, verify password
  - Increment view count
  - Return conversation data (extractedContent, structuredContent)

- `revokeShareLink(linkId, userId)`:
  - Verify ownership, deactivate

### Part C: Update project service for authorization

Update `src/features/projects/services/project.service.ts`:
- When listing conversations or accessing a project, check if user is owner OR a member with appropriate role
- Editors can: create/edit conversations, add annotations
- Viewers can: read conversations, listen to TTS
- Owners can: everything + manage members

### Part D: API routes

`src/app/api/projects/[id]/members/route.ts` → GET (list members), POST (invite: { email, role })
`src/app/api/projects/[id]/members/[memberId]/route.ts` → PATCH (update role), DELETE (remove)
`src/app/api/projects/[id]/members/accept/route.ts` → POST (accept invitation)

`src/app/api/conversations/[id]/share/route.ts` → POST (create link), GET (list links)
`src/app/api/conversations/[id]/share/[linkId]/route.ts` → DELETE (revoke)

`src/app/api/shared/[token]/route.ts` → GET (access shared content), POST (submit password if needed)

### Part E: Public shared view page

Create `src/app/shared/[token]/page.tsx`:

- Server component that fetches shared link data
- If expired/inactive/max views: show error message
- If password protected: show password form (client component)
- If accessible: render a simplified read-only reading view with TTS playback
- No sidebar, no AI panel, no annotations — just content + audio player
- No auth required

### Part F: Collaboration UI

Create `src/features/collaboration/components/ProjectMembersPanel.tsx`:
- List of members with role badges
- "Invite" button → email input + role selector dialog
- Owner can change roles (dropdown on each member)
- Owner can remove members (with confirmation)

Create `src/features/collaboration/components/ShareLinkDialog.tsx`:
- "Create Share Link" button
- Options: password (optional), expiry date (optional), max views (optional)
- Shows generated link with copy button
- Lists existing share links with revoke button

Wire ProjectMembersPanel into project settings page.
Wire ShareLinkDialog into conversation menu.

## RULES
- Authorization is checked at SERVICE layer, not just UI
- Share tokens use crypto.randomUUID() — cryptographically secure
- Passwords on shared links use bcrypt (same as user passwords)
- Rate limit shared link access (add a TODO comment — actual rate limiting is infrastructure)
- Removing a member immediately revokes all access
- Each collaborator has independent reading progress (already handled by reading_progress having userId)
- Single quotes, no semicolons, no `any`

## VERIFICATION
1. `npm run lint`
2. `npm run build`
```

---

## EXECUTION ORDER SUMMARY

```
Sequential (must be in order):
P0 → P1 → P2 → P3 → P4 → P5 → P6 → P7

Parallelizable after P1:
P1 → P8  (can run alongside P2-P7)
P1 → P10 (can run alongside P2-P7)

Requires P5:
P5 → P9  (needs playback sessions)
```

### Recommended execution plan:

**Batch 1**: P0 (solo)
**Batch 2**: P1 (solo)
**Batch 3**: P2 + P8 + P10 (parallel — 3 agents)
**Batch 4**: P3 (solo, needs P2)
**Batch 5**: P4 (solo, needs P3)
**Batch 6**: P5 (solo, needs P4)
**Batch 7**: P6 + P9 (parallel — P6 needs P5, P9 needs P5)
**Batch 8**: P7 (solo, needs P6)

### Gate check after every batch:
```bash
npm run lint:strict
npm run build
```
