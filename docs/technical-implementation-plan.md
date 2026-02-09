# ReadAloud AI — Technical Implementation Plan

**Version**: 1.0 | **Date**: February 2026 | **Status**: Implementation Ready

---

## Current State

| Layer | Status | Details |
|-------|--------|---------|
| Auth | Done | Users table, JWT (jose), bcrypt, login/register API routes, auth store (Zustand + Immer + persist) |
| DB | Partial | Single `users` table in `src/lib/db/schema.ts`, Drizzle + PostgreSQL, no schemas/ directory yet |
| UI Shell | Done | Dashboard layout, sidebar, shadcn/ui components, theme toggle, kbar command palette |
| Features | Stub | Only `auth` and `profile` features exist |
| TTS | None | No TTS integration |
| AI | None | No AI/LLM integration |
| Content Pipeline | None | No ingestion, extraction, or parsing |

---

## Architecture Rules (from CLAUDE.md)

- **Pattern**: Controller → Service → Repository (only repos touch Drizzle)
- **DB**: One table per file under `src/lib/db/schemas/`
- **State**: Zustand + Immer, one store per domain, use selectors
- **Types**: Strict — no `any`, no `unknown`, explicit return types
- **Validation**: Zod at API boundaries
- **Files**: Keep under 500 lines, kebab-case for schemas/stores, PascalCase for components

---

## Phase Overview

| Phase | Name | Scope | Depends On |
|-------|------|-------|------------|
| P0 | DB Foundation | Migrate to schemas/ directory, add all core tables | — |
| P1 | Projects & Conversations CRUD | Full CRUD for projects + conversations | P0 |
| P2 | Content Ingestion | Text paste, URL extraction, document upload | P1 |
| P3 | Reading View & Playback UI | Clean reader, audio player bar, text highlighting | P2 |
| P4 | Cloud TTS Integration | Cloud voice engines, streaming audio, voice selection | P3 |
| P5 | Reading Progress & Sync | Position tracking, resume, cross-device sync | P4 |
| P6 | AI Summarization | Multi-level summaries, custom instructions | P5 |
| P7 | AI Q&A & Annotations | In-document Q&A, highlights, key takeaways | P6 |
| P8 | User Preferences & Settings | Voice defaults, speed, theme, notification prefs | P1 |
| P9 | Analytics Dashboard | Personal reading stats, per-conversation metrics | P5 |
| P10 | Collaboration & Sharing | Shared projects, shareable links, roles | P1 |

---

## Phase P0 — DB Foundation

**Goal**: Restructure DB layer to one-table-per-file pattern and create all core tables needed for P1–P5.

### Task P0.1 — Restructure schemas directory

**Agent**: `coder`
**Files to create/modify**:
- `src/lib/db/schemas/users.ts` — move users table here
- `src/lib/db/schemas/index.ts` — barrel export
- `src/lib/db/schema.ts` — re-export from `./schemas`
- `src/lib/db/index.ts` — update import path

**Acceptance**:
- Existing auth API routes still work with the new schema path
- `npm run build` passes
- All existing imports resolve

### Task P0.2 — Projects table

**Agent**: `coder`
**File**: `src/lib/db/schemas/projects.ts`

```
projects
├── id: uuid (PK, defaultRandom)
├── userId: uuid (FK → users.id, NOT NULL)
├── name: text (NOT NULL)
├── description: text (nullable)
├── color: text (nullable, default '#6366f1')
├── icon: text (nullable)
├── isPinned: boolean (default false)
├── isArchived: boolean (default false)
├── createdAt: timestamp (defaultNow, NOT NULL)
├── updatedAt: timestamp (defaultNow, NOT NULL)
```

### Task P0.3 — Conversations table

**Agent**: `coder`
**File**: `src/lib/db/schemas/conversations.ts`

```
conversations
├── id: uuid (PK, defaultRandom)
├── projectId: uuid (FK → projects.id, NOT NULL)
├── userId: uuid (FK → users.id, NOT NULL)
├── title: text (NOT NULL)
├── sourceType: text (NOT NULL) — enum: 'text' | 'url' | 'upload'
├── sourceUrl: text (nullable)
├── originalContent: text (nullable) — raw input
├── extractedContent: text (NOT NULL) — cleaned text
├── structuredContent: jsonb (nullable) — parsed headings/paragraphs
├── language: text (default 'en')
├── isStarred: boolean (default false)
├── isArchived: boolean (default false)
├── createdAt: timestamp (defaultNow, NOT NULL)
├── updatedAt: timestamp (defaultNow, NOT NULL)
```

### Task P0.4 — Reading Progress table

**Agent**: `coder`
**File**: `src/lib/db/schemas/reading-progress.ts`

```
reading_progress
├── id: uuid (PK, defaultRandom)
├── conversationId: uuid (FK → conversations.id, NOT NULL)
├── userId: uuid (FK → users.id, NOT NULL)
├── characterOffset: integer (default 0)
├── paragraphIndex: integer (default 0)
├── percentComplete: real (default 0)
├── playbackSpeed: real (default 1.0)
├── voiceId: text (nullable)
├── updatedAt: timestamp (defaultNow, NOT NULL)
```

**Unique constraint**: (conversationId, userId)

### Task P0.5 — AI Interactions table

**Agent**: `coder`
**File**: `src/lib/db/schemas/ai-interactions.ts`

```
ai_interactions
├── id: uuid (PK, defaultRandom)
├── conversationId: uuid (FK → conversations.id, NOT NULL)
├── userId: uuid (FK → users.id, NOT NULL)
├── type: text (NOT NULL) — 'summary' | 'qa' | 'takeaways' | 'annotation' | 'translation'
├── input: text (nullable) — user prompt/question
├── output: text (NOT NULL) — AI response
├── metadata: jsonb (nullable) — summary level, target language, etc.
├── createdAt: timestamp (defaultNow, NOT NULL)
```

### Task P0.6 — Annotations table

**Agent**: `coder`
**File**: `src/lib/db/schemas/annotations.ts`

```
annotations
├── id: uuid (PK, defaultRandom)
├── conversationId: uuid (FK → conversations.id, NOT NULL)
├── userId: uuid (FK → users.id, NOT NULL)
├── startOffset: integer (NOT NULL)
├── endOffset: integer (NOT NULL)
├── selectedText: text (NOT NULL)
├── note: text (nullable)
├── aiExplanation: text (nullable)
├── color: text (default '#fbbf24')
├── createdAt: timestamp (defaultNow, NOT NULL)
```

### Task P0.7 — User Preferences table

**Agent**: `coder`
**File**: `src/lib/db/schemas/user-preferences.ts`

```
user_preferences
├── id: uuid (PK, defaultRandom)
├── userId: uuid (FK → users.id, UNIQUE, NOT NULL)
├── defaultVoiceId: text (nullable)
├── defaultSpeed: real (default 1.0)
├── defaultLanguage: text (default 'en')
├── theme: text (default 'system') — 'light' | 'dark' | 'sepia' | 'system'
├── fontSize: integer (default 16)
├── lineSpacing: real (default 1.6)
├── progressSyncInterval: integer (default 120) — seconds
├── updatedAt: timestamp (defaultNow, NOT NULL)
```

### Task P0.8 — Relations file

**Agent**: `coder`
**File**: `src/lib/db/schemas/relations.ts`

Define all Drizzle relations:
- users → many projects, many reading_progress, one user_preferences
- projects → many conversations, one user
- conversations → many ai_interactions, many annotations, many reading_progress, one project
- reading_progress → one conversation, one user

### Task P0.9 — Update barrel exports and generate migration

**Agent**: `coder`

- Update `src/lib/db/schemas/index.ts` to export all tables + relations
- Update `src/lib/db/schema.ts` to re-export from `./schemas`
- Run `npx drizzle-kit generate`

---

### P0 Gate — Test & Lint

```bash
# 1. Lint
npm run lint:strict

# 2. Build (type-checks all schema files)
npm run build

# 3. Verify migration generated
ls drizzle/*.sql

# 4. Verify schema push (against local/dev DB)
npx drizzle-kit push
```

**Review checklist**:
- [ ] Every table is in its own file under `schemas/`
- [ ] All FK references use correct table names
- [ ] `$inferSelect` and `$inferInsert` types exported from every table file
- [ ] Relations file covers all FK relationships
- [ ] Build passes with zero errors
- [ ] Lint passes with zero warnings

---

## Phase P1 — Projects & Conversations CRUD

**Goal**: Full repository → service → controller stack for projects and conversations, with API routes and Zustand stores.

### Task P1.1 — Projects feature structure

**Agent**: `coder`

Create the full feature directory:

```
src/features/projects/
├── repositories/project.repository.ts
├── services/project.service.ts
├── controllers/project.controller.ts
├── types.ts
```

**Repository methods**:
- `findAllByUserId(userId: string): Promise<Project[]>`
- `findById(id: string): Promise<Project | null>`
- `create(data: NewProject): Promise<Project>`
- `update(id: string, data: Partial<NewProject>): Promise<Project | null>`
- `delete(id: string): Promise<boolean>`
- `archive(id: string): Promise<Project | null>`
- `togglePin(id: string): Promise<Project | null>`

**Service methods** — same as repo plus:
- Validate ownership (userId matches)
- Enforce free-tier limit (max 3 projects)

**Controller methods**:
- `list(req)` — GET, returns user's projects
- `create(req)` — POST, Zod validates { name, description?, color?, icon? }
- `update(req)` — PATCH, Zod validates partial fields
- `remove(req)` — DELETE

### Task P1.2 — Projects API routes

**Agent**: `coder`

```
src/app/api/projects/route.ts          → GET (list), POST (create)
src/app/api/projects/[id]/route.ts     → GET (detail), PATCH (update), DELETE (remove)
src/app/api/projects/[id]/archive/route.ts → PATCH (toggle archive)
src/app/api/projects/[id]/pin/route.ts     → PATCH (toggle pin)
```

All routes must:
- Extract userId from JWT session (use existing `src/lib/auth/session.ts`)
- Return proper HTTP status codes (201, 200, 404, 403, 400)

### Task P1.3 — Conversations feature structure

**Agent**: `coder`

```
src/features/conversations/
├── repositories/conversation.repository.ts
├── services/conversation.service.ts
├── controllers/conversation.controller.ts
├── types.ts
```

**Repository methods**:
- `findAllByProjectId(projectId: string): Promise<Conversation[]>`
- `findById(id: string): Promise<Conversation | null>`
- `create(data: NewConversation): Promise<Conversation>`
- `update(id: string, data: Partial<NewConversation>): Promise<Conversation | null>`
- `delete(id: string): Promise<boolean>`
- `moveTo(id: string, projectId: string): Promise<Conversation | null>`

**Service methods** — same plus:
- Validate user owns the parent project
- Enforce free-tier limit (max 10 conversations per project)
- Auto-detect language from content (placeholder for P2)

### Task P1.4 — Conversations API routes

**Agent**: `coder`

```
src/app/api/projects/[id]/conversations/route.ts           → GET (list), POST (create)
src/app/api/conversations/[id]/route.ts                     → GET, PATCH, DELETE
src/app/api/conversations/[id]/move/route.ts                → PATCH (move to project)
```

### Task P1.5 — Zustand stores

**Agent**: `coder`

**File**: `src/store/project-store.ts`
- State: `projects: Project[]`, `selectedProject: Project | null`, `isLoading`, `error`
- Actions: `fetchProjects`, `createProject`, `updateProject`, `deleteProject`, `selectProject`, `reset`

**File**: `src/store/conversation-store.ts`
- State: `conversations: Conversation[]`, `selectedConversation: Conversation | null`, `isLoading`, `error`
- Actions: `fetchConversations(projectId)`, `createConversation`, `updateConversation`, `deleteConversation`, `selectConversation`, `reset`

### Task P1.6 — Types

**Agent**: `coder`

**File**: `src/types/api.ts`

```typescript
interface ApiResponse<T> {
  data: T
  success: boolean
  message?: string
}

interface PaginatedResponse<T> extends ApiResponse<T[]> {
  total: number
  page: number
  limit: number
}
```

**File**: `src/features/projects/types.ts` — CreateProjectInput, UpdateProjectInput
**File**: `src/features/conversations/types.ts` — CreateConversationInput, UpdateConversationInput, SourceType

---

### P1 Gate — Test & Lint

```bash
# 1. Lint
npm run lint:strict

# 2. Build
npm run build

# 3. Manual API test (via curl or REST client)
# POST /api/projects → creates project
# GET  /api/projects → returns project list
# POST /api/projects/:id/conversations → creates conversation
# GET  /api/projects/:id/conversations → returns conversations
```

**Review checklist**:
- [ ] Repository is the ONLY layer importing Drizzle schema
- [ ] Service layer handles business logic (ownership, limits)
- [ ] Controller uses Zod for validation
- [ ] No `any` types anywhere
- [ ] All functions have explicit return types
- [ ] Zustand stores use Immer and provide `reset()`
- [ ] API routes extract userId from session, not from request body
- [ ] Proper error responses (400, 403, 404, 500)

---

## Phase P2 — Content Ingestion

**Goal**: Three ingestion paths — paste text, paste URL (with extraction), upload document (PDF, DOCX, TXT, Markdown, EPUB).

### Task P2.1 — Text paste handler

**Agent**: `coder`

**File**: `src/features/conversations/services/ingestion.service.ts`

```typescript
interface IngestionResult {
  title: string
  extractedContent: string
  structuredContent: StructuredContent
  language: string
  sourceType: SourceType
}

interface StructuredContent {
  sections: Section[]
  wordCount: number
  estimatedReadTime: number // minutes
}

interface Section {
  type: 'heading' | 'paragraph' | 'list' | 'code' | 'blockquote'
  level?: number // for headings: 1-6
  content: string
  startOffset: number
  endOffset: number
}
```

**Method**: `ingestText(rawText: string): Promise<IngestionResult>`
- Parse raw text into structured sections (split by double newline, detect markdown headings)
- Auto-detect language (use a lightweight library or regex heuristic)
- Generate a title from first heading or first 60 chars

### Task P2.2 — URL extraction

**Agent**: `coder`

**Dependencies**: Install `@extractus/article-extractor` (or similar)

**File**: `src/features/conversations/services/url-extractor.service.ts`

**Method**: `extractFromUrl(url: string): Promise<IngestionResult>`
- Fetch the URL server-side
- Extract article content (strip ads, nav, footer)
- Parse into structured sections
- Extract title, language
- Return clean content

**File**: `src/app/api/conversations/ingest-url/route.ts`
- POST { url, projectId }
- Validate URL format with Zod
- Call ingestion, create conversation

### Task P2.3 — Document upload

**Agent**: `coder`

**Dependencies**: Install `pdf-parse` for PDF, `mammoth` for DOCX, `marked` for Markdown

**File**: `src/features/conversations/services/document-parser.service.ts`

**Methods**:
- `parsePdf(buffer: Buffer): Promise<IngestionResult>`
- `parseDocx(buffer: Buffer): Promise<IngestionResult>`
- `parseMarkdown(text: string): Promise<IngestionResult>`
- `parseTxt(text: string): Promise<IngestionResult>`
- `parseEpub(buffer: Buffer): Promise<IngestionResult>` — Phase 2 stretch or defer to P7

**File**: `src/app/api/conversations/upload/route.ts`
- POST multipart/form-data with file + projectId
- Validate file type and size (10MB free, 100MB pro)
- Route to correct parser
- Create conversation with result

### Task P2.4 — Ingestion UI components

**Agent**: `coder`

**File**: `src/features/conversations/components/IngestTextDialog.tsx`
- Modal/dialog with large textarea
- Project selector dropdown
- Submit → POST /api/projects/:id/conversations with sourceType='text'

**File**: `src/features/conversations/components/IngestUrlDialog.tsx`
- URL input field with validation
- Project selector
- Loading state during extraction
- Submit → POST /api/conversations/ingest-url

**File**: `src/features/conversations/components/UploadDocumentDialog.tsx`
- Use existing `src/components/file-uploader.tsx` (react-dropzone)
- Show supported formats
- Upload progress
- Project selector
- Submit → POST /api/conversations/upload

### Task P2.5 — Dashboard quick actions

**Agent**: `coder`

Update `src/app/dashboard/page.tsx` to show:
- "Paste Text" button → opens IngestTextDialog
- "Paste URL" button → opens IngestUrlDialog
- "Upload Document" button → opens UploadDocumentDialog
- Recent conversations list with progress indicators

---

### P2 Gate — Test & Lint

```bash
npm run lint:strict
npm run build
```

**Functional tests** (manual or integration):
- [ ] Paste 1000-word text → conversation created with structured content
- [ ] Paste a Wikipedia URL → article extracted, title correct, content clean
- [ ] Upload a PDF → text extracted, sections preserved
- [ ] Upload a DOCX → text extracted
- [ ] Upload a .md file → headings parsed correctly
- [ ] File over size limit → proper 400 error
- [ ] Invalid URL → proper 400 error
- [ ] Empty text → proper 400 error

**Review checklist**:
- [ ] URL fetching is server-side only (no SSRF — validate URL scheme is http/https)
- [ ] File upload validates MIME type, not just extension
- [ ] No content stored in filesystem — all in DB
- [ ] Structured content JSON shape is consistent across all parsers

---

## Phase P3 — Reading View & Playback UI

**Goal**: Build the conversation reading view with clean text display, real-time word highlighting, table of contents panel, and audio player bar.

### Task P3.1 — Conversation page route

**Agent**: `coder`

**File**: `src/app/dashboard/projects/[projectId]/conversations/[conversationId]/page.tsx`

Server component that:
- Fetches conversation data (extracted + structured content)
- Fetches reading progress
- Passes to client layout

### Task P3.2 — Reading view layout

**Agent**: `coder`

**File**: `src/features/conversations/components/ReadingLayout.tsx`

Three-panel layout using `react-resizable-panels`:
- **Left**: Table of contents (collapsible)
- **Center**: Reading content with section-by-section rendering
- **Right**: AI panel placeholder (collapsible, built in P6-P7)
- **Bottom**: Audio player bar (fixed)

### Task P3.3 — Content renderer

**Agent**: `coder`

**File**: `src/features/conversations/components/ContentRenderer.tsx`

- Renders `structuredContent.sections` as semantic HTML
- Each paragraph/sentence gets a `data-offset` attribute for position tracking
- Currently-playing section gets a highlight CSS class
- Click on any paragraph → sets playback position (via store)

### Task P3.4 — Table of contents panel

**Agent**: `coder`

**File**: `src/features/conversations/components/TableOfContents.tsx`

- Extracts headings from structuredContent
- Click heading → scrolls to section + updates playback position
- Highlights current section in TOC

### Task P3.5 — Audio player bar

**Agent**: `coder`

**File**: `src/features/conversations/components/AudioPlayerBar.tsx`

UI only (no actual audio yet — that's P4):
- Play/Pause button
- Skip forward/backward buttons
- Progress scrubber/slider
- Speed selector (0.5x–4.0x)
- Voice selector dropdown (placeholder)
- Current section / total time display

**File**: `src/store/playback-store.ts`
```
State: isPlaying, currentOffset, currentParagraph, speed, voiceId, duration, isBuffering
Actions: play, pause, seekTo, setSpeed, setVoice, skipForward, skipBackward, reset
```

### Task P3.6 — Keyboard shortcuts

**Agent**: `coder`

**File**: `src/features/conversations/hooks/usePlaybackShortcuts.ts`

Register keyboard handlers:
- Space → play/pause
- Arrow Right → skip sentence
- Arrow Left → skip back sentence
- Shift+Right → speed up
- Shift+Left → speed down
- Ctrl+Right → next section
- Ctrl+Left → prev section

### Task P3.7 — Reading view theme modes

**Agent**: `coder`

**File**: `src/features/conversations/components/ReadingSettings.tsx`

- Font size slider (12–28px)
- Line spacing slider (1.2–2.4)
- Theme: light / dark / sepia
- Font family: default / serif / dyslexia-friendly (OpenDyslexic)

---

### P3 Gate — Test & Lint

```bash
npm run lint:strict
npm run build
```

**Functional tests**:
- [ ] Navigate to a conversation → reading view renders content correctly
- [ ] TOC shows headings, clicking scrolls to section
- [ ] Audio player bar renders with all controls
- [ ] Keyboard shortcuts fire correct playback store actions
- [ ] Reading settings persist changes visually
- [ ] Resizable panels work, collapsing/expanding
- [ ] Mobile responsive: panels stack vertically, player bar stays at bottom

**Review checklist**:
- [ ] ContentRenderer uses semantic HTML (h1-h6, p, ul, code)
- [ ] All interactive elements have ARIA labels
- [ ] No hardcoded colors — uses CSS variables / Tailwind theme
- [ ] Playback store follows Zustand + Immer pattern with `reset()`

---

## Phase P4 — Cloud TTS Integration

**Goal**: Integrate a cloud TTS provider, stream audio, wire up the player bar to actual audio playback.

### Task P4.1 — TTS service abstraction

**Agent**: `coder`

**File**: `src/features/tts/types.ts`

```typescript
interface TTSProvider {
  id: string
  name: string
  synthesize(text: string, voiceId: string, speed: number): Promise<ReadableStream<Uint8Array>>
  listVoices(): Promise<Voice[]>
}

interface Voice {
  id: string
  name: string
  language: string
  gender: 'male' | 'female' | 'neutral'
  accent: string
  previewUrl: string | null
  provider: string
}
```

### Task P4.2 — Cloud TTS provider implementation

**Agent**: `coder`

**File**: `src/features/tts/providers/openai-tts.provider.ts`

Implement `TTSProvider` for OpenAI TTS (or ElevenLabs / Google Cloud TTS — choose one primary):
- `synthesize()` returns streaming audio
- `listVoices()` returns available voices

**File**: `src/features/tts/services/tts.service.ts`
- Manages provider registry
- Routes synthesis requests to selected provider
- Handles provider fallback if primary fails

### Task P4.3 — TTS API route (streaming)

**Agent**: `coder`

**File**: `src/app/api/tts/synthesize/route.ts`
- POST { text, voiceId, speed }
- Returns streaming audio response (audio/mpeg)
- Validate text length
- Rate limit by user tier

**File**: `src/app/api/tts/voices/route.ts`
- GET → returns available voices grouped by language/gender

### Task P4.4 — Client-side audio engine

**Agent**: `coder`

**File**: `src/features/tts/hooks/useAudioEngine.ts`

Custom hook that:
- Takes structured content sections
- Synthesizes audio chunk-by-chunk (paragraph or sentence level)
- Uses Web Audio API or `<audio>` element for playback
- Pre-buffers next chunk while current plays
- Emits current offset/paragraph as playback progresses
- Updates playback store in real time

### Task P4.5 — Wire audio engine to UI

**Agent**: `coder`

Update `AudioPlayerBar.tsx` and `ContentRenderer.tsx`:
- Play button triggers `useAudioEngine.play()`
- Scrubber position syncs with audio progress
- Current paragraph/sentence highlights in real time
- Speed changes apply immediately to audio
- Voice selector populated from `/api/tts/voices`

### Task P4.6 — Voice preview

**Agent**: `coder`

**File**: `src/features/tts/components/VoiceSelector.tsx`

- Dropdown with voice cards (name, language, gender)
- Preview button plays a sample sentence in selected voice
- "Set as default" option

---

### P4 Gate — Test & Lint

```bash
npm run lint:strict
npm run build
```

**Functional tests**:
- [ ] Press Play → audio starts from beginning
- [ ] Audio highlights current sentence/paragraph in real time
- [ ] Pause → audio stops, position preserved
- [ ] Speed slider → audio speed changes without restart
- [ ] Skip forward/back → moves to next/prev sentence
- [ ] Voice selector → lists voices from API
- [ ] Voice preview → plays sample
- [ ] Network error during synthesis → graceful error message (no crash)

**Review checklist**:
- [ ] TTS API key is in `.env.local`, never hardcoded
- [ ] Audio streaming uses proper Content-Type headers
- [ ] Provider abstraction allows swapping providers without UI changes
- [ ] Audio engine cleans up resources on unmount (no memory leaks)
- [ ] Rate limiting is in place for TTS API

---

## Phase P5 — Reading Progress & Sync

**Goal**: Persist reading position to DB, resume from last position, cross-device sync.

### Task P5.1 — Reading progress repository + service

**Agent**: `coder`

```
src/features/reading-progress/
├── repositories/reading-progress.repository.ts
├── services/reading-progress.service.ts
├── controllers/reading-progress.controller.ts
```

**Repository methods**:
- `findByConversationAndUser(conversationId, userId): Promise<ReadingProgress | null>`
- `upsert(data: UpsertReadingProgress): Promise<ReadingProgress>`

**Service methods**:
- `getProgress(conversationId, userId)` — returns current position
- `updateProgress(conversationId, userId, { characterOffset, paragraphIndex, percentComplete, playbackSpeed, voiceId })` — upsert
- `calculateTimeRemaining(conversation, progress)` — estimated time left

### Task P5.2 — Progress API routes

**Agent**: `coder`

```
src/app/api/conversations/[id]/progress/route.ts
  → GET: returns current progress
  → PUT: updates progress (called periodically from client)
```

### Task P5.3 — Client-side progress sync

**Agent**: `coder`

**File**: `src/features/reading-progress/hooks/useProgressSync.ts`

- On mount: fetch progress from API, set playback position
- During playback: debounced save every N seconds (configurable, default 120s)
- On pause/stop: immediate save
- On `beforeunload`: final save via `navigator.sendBeacon`
- On visibility change (tab hidden): save immediately

### Task P5.4 — Resume behavior UI

**Agent**: `coder`

Update conversation page:
- On load, if saved progress exists, show toast: "Resuming from where you left off"
- Toast includes "Restart" button to go back to beginning
- Progress bar on conversation cards in project list

### Task P5.5 — Project & dashboard progress indicators

**Agent**: `coder`

- Conversation card: progress bar (% complete)
- Project card: aggregate progress (avg of conversations)
- Dashboard: recently active conversations with progress

---

### P5 Gate — Test & Lint

```bash
npm run lint:strict
npm run build
```

**Functional tests**:
- [ ] Start reading, close tab → reopen → resumes from saved position
- [ ] Progress saves on pause
- [ ] Progress saves on `beforeunload`
- [ ] Progress bar on conversation card reflects actual position
- [ ] Two browser windows show same progress after refresh
- [ ] "Restart" button resets position to 0

**Review checklist**:
- [ ] `sendBeacon` used for unload saves (not fetch — which may be canceled)
- [ ] Debounced save interval is configurable via user preferences
- [ ] Upsert avoids duplicate progress rows (unique constraint on conversationId + userId)
- [ ] No progress data leaks between users

---

## Phase P6 — AI Summarization

**Goal**: Multi-level summaries (TL;DR, short, medium, detailed) + custom instruction summaries, saved to DB, playable via TTS.

### Task P6.1 — AI service abstraction

**Agent**: `coder`

**File**: `src/features/ai/types.ts`

```typescript
interface AIProvider {
  id: string
  complete(prompt: string, options: CompletionOptions): Promise<string>
  stream(prompt: string, options: CompletionOptions): AsyncGenerator<string>
}

interface CompletionOptions {
  maxTokens?: number
  temperature?: number
  systemPrompt?: string
}

type SummaryLevel = 'tldr' | 'short' | 'medium' | 'detailed' | 'custom'
```

**File**: `src/features/ai/providers/openai.provider.ts`
- Implement AIProvider for OpenAI (or Anthropic)

**File**: `src/features/ai/services/ai.service.ts`
- Provider registry + routing

### Task P6.2 — Summarization service

**Agent**: `coder`

**File**: `src/features/ai/services/summarization.service.ts`

**Methods**:
- `summarize(content: string, level: SummaryLevel, customInstruction?: string): Promise<string>`
- Build prompts per level:
  - TL;DR: "Summarize in 2-3 sentences..."
  - Short: "Write a paragraph summary..."
  - Medium: "Write a half-page summary preserving key arguments..."
  - Detailed: "Write a comprehensive summary at 20-30% of original length..."
  - Custom: pass user instruction directly

### Task P6.3 — Summarization API + DB persistence

**Agent**: `coder`

**File**: `src/app/api/conversations/[id]/summarize/route.ts`
- POST { level, customInstruction? }
- Calls summarization service
- Saves result to `ai_interactions` table with type='summary'
- Returns summary text

**File**: `src/app/api/conversations/[id]/ai-interactions/route.ts`
- GET → returns all AI interactions for a conversation (summaries, Q&A, etc.)

### Task P6.4 — Summarization UI

**Agent**: `coder`

**File**: `src/features/ai/components/SummaryPanel.tsx`

- Level selector (TL;DR, Short, Medium, Detailed, Custom)
- Custom instruction textarea (shown when "Custom" selected)
- Generate button with loading state
- Display generated summary
- "Play Summary" button (uses TTS to read the summary)
- List of previously generated summaries for this conversation

---

### P6 Gate — Test & Lint

```bash
npm run lint:strict
npm run build
```

**Functional tests**:
- [ ] Select "TL;DR" → generates 2-3 sentence summary
- [ ] Select "Detailed" → generates longer summary
- [ ] Custom instruction → respects user prompt
- [ ] Summary saved to DB → reappears on page reload
- [ ] "Play Summary" → TTS reads the summary text
- [ ] Multiple summaries per conversation → all listed
- [ ] AI API key missing → proper error message, no crash

**Review checklist**:
- [ ] AI API key in `.env.local`, never exposed to client
- [ ] AI calls are server-side only
- [ ] Prompt injection mitigation: user content is treated as data, not instructions
- [ ] Summary length is reasonable for each level
- [ ] Token limits prevent excessive API costs

---

## Phase P7 — AI Q&A & Annotations

**Goal**: Ask questions about content, highlight text for AI explanation, extract key takeaways.

### Task P7.1 — Q&A service

**Agent**: `coder`

**File**: `src/features/ai/services/qa.service.ts`

**Methods**:
- `askQuestion(content: string, question: string, history: QAMessage[]): Promise<string>`
- System prompt grounds answers in document content with paragraph citations

### Task P7.2 — Q&A API route

**Agent**: `coder`

**File**: `src/app/api/conversations/[id]/qa/route.ts`
- POST { question }
- Returns answer with citations
- Saves to `ai_interactions` table with type='qa'

### Task P7.3 — Q&A panel UI

**Agent**: `coder`

**File**: `src/features/ai/components/QAPanel.tsx`

- Chat-style interface in the right panel
- Input box for questions
- Answers displayed with citation links (click → jumps to paragraph)
- "Play Answer" button for TTS
- Conversation history for follow-ups

### Task P7.4 — Key takeaways service + UI

**Agent**: `coder`

**File**: `src/features/ai/services/takeaways.service.ts`
- `extractTakeaways(content: string): Promise<string[]>`
- Returns bullet-point list of key findings/claims/actions

**File**: `src/app/api/conversations/[id]/takeaways/route.ts`
- POST → generates and saves takeaways

**File**: `src/features/ai/components/TakeawaysPanel.tsx`
- One-click generate
- Bulleted list display
- Copy / export / play aloud

### Task P7.5 — Text annotations

**Agent**: `coder`

**File**: `src/features/annotations/repositories/annotation.repository.ts`
**File**: `src/features/annotations/services/annotation.service.ts`
**File**: `src/features/annotations/controllers/annotation.controller.ts`

- CRUD for annotations
- AI explain/simplify/translate on highlighted text

**File**: `src/app/api/conversations/[id]/annotations/route.ts`
- GET → list annotations for conversation
- POST { startOffset, endOffset, selectedText, note? } → create
- DELETE :annotationId → remove

**File**: `src/features/annotations/components/HighlightPopover.tsx`
- On text selection in ContentRenderer → show popover
- Options: Highlight, Add Note, Ask AI, Simplify, Translate
- AI actions save result to annotation's `aiExplanation` field

---

### P7 Gate — Test & Lint

```bash
npm run lint:strict
npm run build
```

**Functional tests**:
- [ ] Ask "What are the main arguments?" → answer references specific paragraphs
- [ ] Follow-up question uses conversation context
- [ ] Key takeaways returns bullet list
- [ ] Select text → popover appears with actions
- [ ] "Ask AI" on highlight → explanation stored
- [ ] Annotations persist across page reloads
- [ ] All AI outputs are playable via TTS

**Review checklist**:
- [ ] Q&A citations reference actual paragraph indices
- [ ] Annotation offsets are consistent with content (no drift)
- [ ] Text selection works on mobile (touch events)
- [ ] AI panel is accessible via keyboard
- [ ] No double-save on rapid clicks

---

## Phase P8 — User Preferences & Settings

**Goal**: User profile editing, voice/playback defaults, notification preferences, reading view customization.

### Task P8.1 — User preferences feature

**Agent**: `coder`

```
src/features/preferences/
├── repositories/preference.repository.ts
├── services/preference.service.ts
├── controllers/preference.controller.ts
```

**API routes**:
```
src/app/api/user/preferences/route.ts → GET, PUT
src/app/api/user/profile/route.ts     → GET, PATCH
```

### Task P8.2 — Settings page UI

**Agent**: `coder`

**File**: `src/app/dashboard/settings/page.tsx`

Tabs:
- **Profile**: name, email, avatar upload
- **Playback**: default voice, default speed, skip interval
- **Reading**: theme, font size, line spacing, font family
- **Notifications**: daily reminder toggle, reminder time, weekly digest toggle
- **Data**: export all data, delete account

### Task P8.3 — Apply preferences globally

**Agent**: `coder`

- On login, fetch preferences and hydrate into a `usePreferencesStore`
- Reading view uses preferences as defaults (overrideable per conversation)
- New conversations inherit default voice and speed from preferences

---

### P8 Gate — Test & Lint

```bash
npm run lint:strict
npm run build
```

**Functional tests**:
- [ ] Change default speed to 1.5x → new conversations start at 1.5x
- [ ] Change theme to sepia → reading view reflects immediately
- [ ] Change font size → reading view updates
- [ ] Profile update saves to DB and auth store

**Review checklist**:
- [ ] Preferences store hydrates on login, resets on logout
- [ ] Per-conversation overrides don't mutate global preferences
- [ ] Delete account flow confirms twice before executing

---

## Phase P9 — Analytics Dashboard

**Goal**: Personal reading stats — time spent, documents completed, streaks, per-conversation metrics.

### Task P9.1 — Analytics service

**Agent**: `coder`

**File**: `src/features/analytics/services/analytics.service.ts`

**Methods**:
- `getUserStats(userId): Promise<UserStats>` — total time, docs completed, streak
- `getConversationStats(conversationId): Promise<ConversationStats>` — time spent, replays, AI interactions
- `getActivityHeatmap(userId, range): Promise<HeatmapData>` — daily activity for N days
- `getProjectStats(projectId): Promise<ProjectStats>` — aggregate completion

### Task P9.2 — Playback session tracking

**Agent**: `coder`

**File**: `src/lib/db/schemas/playback-sessions.ts`

```
playback_sessions
├── id: uuid (PK)
├── conversationId: uuid (FK)
├── userId: uuid (FK)
├── startedAt: timestamp
├── endedAt: timestamp (nullable)
├── durationSeconds: integer
├── startOffset: integer
├── endOffset: integer
```

Track every play/pause cycle as a session for analytics.

### Task P9.3 — Analytics API routes

**Agent**: `coder`

```
src/app/api/analytics/overview/route.ts     → GET user stats
src/app/api/analytics/heatmap/route.ts      → GET activity heatmap
src/app/api/analytics/conversations/[id]/route.ts → GET conversation stats
```

### Task P9.4 — Analytics page UI

**Agent**: `coder`

**File**: `src/app/dashboard/analytics/page.tsx`

- Total listening time card
- Documents completed vs in-progress
- Streak counter
- Activity heatmap (recharts)
- Average speed trend
- Most active hours chart

---

### P9 Gate — Test & Lint

```bash
npm run lint:strict
npm run build
```

**Functional tests**:
- [ ] After 5 minutes of playback → session recorded in DB
- [ ] Analytics page shows correct total time
- [ ] Heatmap reflects actual usage days
- [ ] Streak increments on consecutive days

**Review checklist**:
- [ ] Session tracking doesn't impact playback performance
- [ ] Analytics queries are indexed and performant
- [ ] No PII in analytics data beyond userId

---

## Phase P10 — Collaboration & Sharing

**Goal**: Invite users to projects, role-based access, shareable public links.

### Task P10.1 — Project members table

**Agent**: `coder`

**File**: `src/lib/db/schemas/project-members.ts`

```
project_members
├── id: uuid (PK)
├── projectId: uuid (FK)
├── userId: uuid (FK)
├── role: text ('owner' | 'editor' | 'viewer')
├── invitedAt: timestamp
├── acceptedAt: timestamp (nullable)
```

### Task P10.2 — Shared links table

**Agent**: `coder`

**File**: `src/lib/db/schemas/shared-links.ts`

```
shared_links
├── id: uuid (PK)
├── conversationId: uuid (FK)
├── createdByUserId: uuid (FK)
├── token: text (UNIQUE, NOT NULL) — random secure token
├── isPasswordProtected: boolean (default false)
├── passwordHash: text (nullable)
├── expiresAt: timestamp (nullable)
├── maxViews: integer (nullable)
├── viewCount: integer (default 0)
├── isActive: boolean (default true)
├── createdAt: timestamp
```

### Task P10.3 — Collaboration service + API

**Agent**: `coder`

```
src/features/collaboration/
├── repositories/project-member.repository.ts
├── services/collaboration.service.ts
├── controllers/collaboration.controller.ts
```

**API routes**:
```
src/app/api/projects/[id]/members/route.ts       → GET, POST (invite)
src/app/api/projects/[id]/members/[userId]/route.ts → PATCH (role), DELETE (remove)
src/app/api/conversations/[id]/share/route.ts     → POST (create link), DELETE (revoke)
src/app/shared/[token]/route.ts or page.tsx        → Public read-only view
```

### Task P10.4 — Collaboration UI

**Agent**: `coder`

- Project settings: "Members" tab with invite form and role management
- Conversation menu: "Share" option → generates link with options
- Public shared view: read-only reader with TTS playback, no auth required

---

### P10 Gate — Test & Lint

```bash
npm run lint:strict
npm run build
```

**Functional tests**:
- [ ] Invite user by email → they see the project after accepting
- [ ] Editor can add conversations, Viewer cannot
- [ ] Owner can change roles, others cannot
- [ ] Shared link → opens public reader
- [ ] Password-protected link → prompts for password
- [ ] Expired link → shows expiry message
- [ ] Each collaborator has independent reading progress

**Review checklist**:
- [ ] Authorization checked at service layer, not just UI
- [ ] Shared link tokens are cryptographically random (crypto.randomUUID or similar)
- [ ] Password-protected links use bcrypt
- [ ] Rate limiting on share link access
- [ ] Removing a member revokes all their access immediately

---

## Agent Team Assignment Matrix

| Phase | Lead Agent | Supporting Agents | Estimated Tasks |
|-------|-----------|-------------------|-----------------|
| P0 | `coder` | `reviewer` | 9 |
| P1 | `coder` | `reviewer`, `tester` | 6 |
| P2 | `coder` | `security-auditor` (URL fetching) | 5 |
| P3 | `coder` | `reviewer` | 7 |
| P4 | `coder` | `tester` | 6 |
| P5 | `coder` | `tester` | 5 |
| P6 | `coder` | `security-auditor` (prompt injection) | 4 |
| P7 | `coder` | `reviewer` | 5 |
| P8 | `coder` | `reviewer` | 3 |
| P9 | `coder` | `tester` | 4 |
| P10 | `coder` | `security-auditor`, `reviewer` | 4 |

---

## Cross-Phase Dependencies

```
P0 ──→ P1 ──→ P2 ──→ P3 ──→ P4 ──→ P5 ──→ P6 ──→ P7
              │                              │
              └──→ P8 (can parallel after P1) │
                                              └──→ P9 (needs P5 progress data)
       P1 ──→ P10 (can parallel after P1)
```

**Parallelizable**:
- P8 can start after P1 completes (independent of P2–P5)
- P10 can start after P1 completes (independent of P2–P5)
- P9 must wait for P5 (needs playback session data)
- P6 and P7 are sequential (P7 builds on P6's AI infrastructure)

---

## Environment Variables Required

Add to `.env.local` as needed per phase:

```bash
# Existing
DATABASE_URL=postgresql://...
JWT_SECRET=...

# P4 — TTS
OPENAI_API_KEY=sk-...          # Or ELEVENLABS_API_KEY, GOOGLE_TTS_KEY

# P6/P7 — AI
AI_PROVIDER_API_KEY=sk-...     # For summarization, Q&A

# P10 — Email (invitations)
SMTP_HOST=...
SMTP_PORT=...
SMTP_USER=...
SMTP_PASS=...
```

---

## Definition of Done (per phase)

1. `npm run lint:strict` passes (zero warnings)
2. `npm run build` succeeds
3. All new DB tables have migrations generated via `npx drizzle-kit generate`
4. All API routes return proper status codes and error shapes
5. All Zustand stores use Immer and provide `reset()`
6. No `any` or `unknown` types
7. All functions have explicit return types
8. Repositories are the ONLY layer touching Drizzle
9. Zod validation at every API boundary
10. No secrets in source code

---

*End of Technical Implementation Plan*
