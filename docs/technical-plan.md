# VoiceReader Technical Implementation Plan

## Agent Team Execution Guide

**Project:** VoiceReader - Universal Text-to-Speech Platform
**Stack:** Next.js 16 (App Router) | TypeScript 5.7 | PostgreSQL + Drizzle ORM | Zustand + Immer | Shadcn UI | Tailwind CSS v4
**Architecture:** Controller -> Service -> Repository (per CLAUDE.md)
**Existing Foundation:** Auth system (JWT + bcrypt), user schema, dashboard layout, 50+ Shadcn UI components, middleware route protection

---

## Phase Overview

| Phase | Name | Depends On | Estimated Tasks | Focus |
|-------|------|------------|-----------------|-------|
| 1 | Database Foundation | - | 8 | All schemas, relations, migrations |
| 2 | Content Ingestion | Phase 1 | 10 | Paste text, upload files, URL extraction |
| 3 | Reader View | Phase 2 | 9 | Content display, navigation, text settings |
| 4 | TTS Playback Engine | Phase 3 | 12 | Audio controls, speed, voice selection |
| 5 | Playback Persistence | Phase 4 | 7 | Position save/resume, cross-device sync |
| 6 | AI Summarization | Phase 2 | 8 | Summary levels, custom prompts |
| 7 | AI Content Interaction | Phase 6 | 9 | Q&A, key points, glossary, translation |
| 8 | Highlights, Bookmarks & Notes | Phase 3 | 8 | Annotations, notes view, export |
| 9 | Project & Conversation Management | Phase 1 | 7 | CRUD, sorting, filtering, search |
| 10 | User Settings & Profile | Phase 1 | 6 | Preferences, usage dashboard, OAuth |
| 11 | Sharing & Collaboration | Phase 9 | 6 | Share links, shared projects |
| 12 | Advanced Features | Phase 4-7 | 10 | Queue, podcast export, focus mode, flashcards |

---

## Phase 1: Database Foundation

**Goal:** Create all database schemas, relations, and run migrations. This is the bedrock — every other phase depends on it.

**Agent Assignment:** 1 database agent (coder), 1 reviewer agent

### Tasks

#### Task 1.1: Create projects schema
**File:** `src/lib/db/schemas/projects.ts`
```
Table: projects
- id: uuid (PK, default random)
- userId: uuid (FK -> users.id, NOT NULL)
- name: text (NOT NULL)
- description: text (nullable)
- color: text (nullable, for color-coding)
- isArchived: boolean (default false)
- createdAt: timestamp (default now)
- updatedAt: timestamp (default now)
```
Export: `Project`, `NewProject` inferred types.

#### Task 1.2: Create conversations schema
**File:** `src/lib/db/schemas/conversations.ts`
```
Table: conversations
- id: uuid (PK, default random)
- projectId: uuid (FK -> projects.id, NOT NULL)
- userId: uuid (FK -> users.id, NOT NULL)
- title: text (NOT NULL)
- sourceType: text (NOT NULL) — enum: 'paste' | 'upload' | 'url'
- sourceUrl: text (nullable)
- sourceFilename: text (nullable)
- originalContent: text (NOT NULL)
- extractedContent: text (NOT NULL)
- contentLanguage: text (nullable)
- status: text (default 'unread') — enum: 'unread' | 'in_progress' | 'completed'
- readingProgress: integer (default 0, 0-100)
- voiceId: text (nullable, per-conversation voice)
- playbackSpeed: real (nullable, per-conversation speed)
- lastListenedAt: timestamp (nullable)
- isArchived: boolean (default false)
- createdAt: timestamp (default now)
- updatedAt: timestamp (default now)
```
Export: `Conversation`, `NewConversation` inferred types.

#### Task 1.3: Create playback_positions schema
**File:** `src/lib/db/schemas/playback-positions.ts`
```
Table: playback_positions
- id: uuid (PK, default random)
- conversationId: uuid (FK -> conversations.id, NOT NULL, UNIQUE)
- userId: uuid (FK -> users.id, NOT NULL)
- contentType: text (default 'original') — 'original' | 'summary_{id}'
- position: integer (NOT NULL, default 0) — character offset
- sentenceIndex: integer (nullable)
- paragraphIndex: integer (nullable)
- percentage: real (default 0)
- updatedAt: timestamp (default now)
```

#### Task 1.4: Create summaries schema
**File:** `src/lib/db/schemas/summaries.ts`
```
Table: summaries
- id: uuid (PK, default random)
- conversationId: uuid (FK -> conversations.id, NOT NULL)
- level: text (NOT NULL) — 'brief' | 'medium' | 'detailed' | 'custom'
- customPrompt: text (nullable)
- content: text (NOT NULL)
- isActive: boolean (default true)
- createdAt: timestamp (default now)
```

#### Task 1.5: Create highlights schema
**File:** `src/lib/db/schemas/highlights.ts`
```
Table: highlights
- id: uuid (PK, default random)
- conversationId: uuid (FK -> conversations.id, NOT NULL)
- userId: uuid (FK -> users.id, NOT NULL)
- startOffset: integer (NOT NULL)
- endOffset: integer (NOT NULL)
- selectedText: text (NOT NULL)
- color: text (default 'yellow')
- note: text (nullable)
- createdAt: timestamp (default now)
```

#### Task 1.6: Create bookmarks schema
**File:** `src/lib/db/schemas/bookmarks.ts`
```
Table: bookmarks
- id: uuid (PK, default random)
- conversationId: uuid (FK -> conversations.id, NOT NULL)
- userId: uuid (FK -> users.id, NOT NULL)
- position: integer (NOT NULL)
- label: text (NOT NULL)
- createdAt: timestamp (default now)
```

#### Task 1.7: Create ai_interactions schema
**File:** `src/lib/db/schemas/ai-interactions.ts`
```
Table: ai_interactions
- id: uuid (PK, default random)
- conversationId: uuid (FK -> conversations.id, NOT NULL)
- userId: uuid (FK -> users.id, NOT NULL)
- type: text (NOT NULL) — 'question' | 'key_points' | 'glossary' | 'translation' | 'simplification' | 'comparison'
- prompt: text (NOT NULL)
- response: text (NOT NULL)
- createdAt: timestamp (default now)
```

#### Task 1.8: Create user_preferences schema + relations + barrel exports
**File:** `src/lib/db/schemas/user-preferences.ts`
```
Table: user_preferences
- id: uuid (PK, default random)
- userId: uuid (FK -> users.id, NOT NULL, UNIQUE)
- defaultVoiceId: text (nullable)
- defaultSpeed: real (default 1.0)
- theme: text (default 'system')
- fontSize: integer (default 16)
- fontFamily: text (default 'system')
- lineSpacing: real (default 1.5)
- dailyGoalMinutes: integer (nullable)
- updatedAt: timestamp (default now)
```

**File:** `src/lib/db/schemas/relations.ts` — All Drizzle relations for the above tables.
**File:** `src/lib/db/schemas/index.ts` — Barrel export of all schemas.
**File:** `src/lib/db/schema.ts` — Re-export from schemas/index.

### Phase 1 Test & Lint Checklist

```bash
# 1. Lint all new schema files
npm run lint

# 2. TypeScript compilation check
npx tsc --noEmit

# 3. Generate Drizzle migrations
npx drizzle-kit generate

# 4. Push schema to dev database (verify no errors)
npx drizzle-kit push

# 5. Verify all inferred types export correctly
# Create a quick smoke test: src/lib/db/__tests__/schema-types.test.ts
# - Import every exported type
# - Assert type shape with satisfies keyword
```

### Phase 1 Review Process

- [ ] Every table in its own file under `src/lib/db/schemas/`
- [ ] All foreign keys reference correct parent tables
- [ ] All inferred types exported (`$inferSelect`, `$inferInsert`)
- [ ] Relations file covers all FK relationships
- [ ] Barrel exports include every schema + relation
- [ ] No `any` or `unknown` types
- [ ] drizzle-kit generate produces clean migration
- [ ] drizzle-kit push succeeds against database

---

## Phase 2: Content Ingestion

**Goal:** Users can paste text, upload documents (PDF/DOCX/TXT/MD), and paste URLs to create conversations. Follows Controller -> Service -> Repository pattern.

**Agent Assignment:** 2 coder agents (1 backend, 1 frontend), 1 reviewer agent

**Dependencies:** Phase 1 complete

### Tasks

#### Task 2.1: Create conversation repository
**File:** `src/features/conversations/repositories/conversation.repository.ts`
- `create(data: NewConversation): Promise<Conversation>`
- `findById(id: string): Promise<Conversation | null>`
- `findByProjectId(projectId: string): Promise<Conversation[]>`
- `findByUserId(userId: string): Promise<Conversation[]>`
- `update(id: string, data: Partial<NewConversation>): Promise<Conversation | null>`
- `delete(id: string): Promise<boolean>`

#### Task 2.2: Create project repository
**File:** `src/features/projects/repositories/project.repository.ts`
- `create(data: NewProject): Promise<Project>`
- `findById(id: string): Promise<Project | null>`
- `findByUserId(userId: string): Promise<Project[]>`
- `update(id: string, data: Partial<NewProject>): Promise<Project | null>`
- `delete(id: string): Promise<boolean>`

#### Task 2.3: Create content extraction service
**File:** `src/features/conversations/services/content-extraction.service.ts`
- `extractFromText(rawText: string): Promise<ExtractedContent>`
- `extractFromUrl(url: string): Promise<ExtractedContent>` — use a library like `@mozilla/readability` + `jsdom` for article extraction
- `extractFromFile(file: Buffer, mimeType: string): Promise<ExtractedContent>` — dispatch to PDF/DOCX/TXT parsers

**Install packages:** `@mozilla/readability`, `jsdom`, `pdf-parse`, `mammoth` (DOCX)

**Type:** `ExtractedContent = { title: string; content: string; language: string | null; metadata: Record<string, string> }`

#### Task 2.4: Create conversation service
**File:** `src/features/conversations/services/conversation.service.ts`
- `createFromText(userId: string, projectId: string, text: string): Promise<Conversation>`
- `createFromUrl(userId: string, projectId: string, url: string): Promise<Conversation>`
- `createFromFile(userId: string, projectId: string, file: Buffer, filename: string, mimeType: string): Promise<Conversation>`
- Business logic: call content-extraction.service, detect language, auto-generate title, create via repository

#### Task 2.5: Create project service
**File:** `src/features/projects/services/project.service.ts`
- `createProject(userId: string, name: string, description?: string): Promise<Project>`
- `getUserProjects(userId: string): Promise<Project[]>`
- `updateProject(id: string, userId: string, data: Partial<NewProject>): Promise<Project | null>`
- `deleteProject(id: string, userId: string): Promise<boolean>`
- Business logic: validate ownership before update/delete

#### Task 2.6: Create conversation controller (API routes)
**File:** `src/features/conversations/controllers/conversation.controller.ts`
- `createConversation(request: NextRequest): Promise<NextResponse>` — handles text/url/file via Zod-validated body
- `getConversation(request: NextRequest, params): Promise<NextResponse>`
- `getConversations(request: NextRequest): Promise<NextResponse>`

**API Routes:**
- `POST /api/conversations` -> `src/app/api/conversations/route.ts`
- `GET /api/conversations` -> `src/app/api/conversations/route.ts`
- `GET /api/conversations/[id]` -> `src/app/api/conversations/[id]/route.ts`

#### Task 2.7: Create project controller (API routes)
**File:** `src/features/projects/controllers/project.controller.ts`

**API Routes:**
- `POST /api/projects` -> `src/app/api/projects/route.ts`
- `GET /api/projects` -> `src/app/api/projects/route.ts`
- `PUT /api/projects/[id]` -> `src/app/api/projects/[id]/route.ts`
- `DELETE /api/projects/[id]` -> `src/app/api/projects/[id]/route.ts`

#### Task 2.8: Create ingestion UI — paste text form
**File:** `src/features/conversations/components/IngestTextForm.tsx`
- Textarea input for raw text paste
- Project selector dropdown
- Submit button -> calls `POST /api/conversations` with `sourceType: 'paste'`
- Loading state, error display, success redirect to reader view

#### Task 2.9: Create ingestion UI — URL input
**File:** `src/features/conversations/components/IngestUrlForm.tsx`
- URL text input with validation
- Project selector dropdown
- Submit -> `POST /api/conversations` with `sourceType: 'url'`
- Loading spinner during extraction, error handling

#### Task 2.10: Create ingestion UI — file upload
**File:** `src/features/conversations/components/IngestFileUpload.tsx`
- Drag-and-drop zone using existing `FormFileUpload` component
- Accept: `.pdf, .docx, .txt, .md, .epub, .rtf`
- Project selector
- Upload via FormData to `POST /api/conversations` with `sourceType: 'upload'`
- Progress indicator, error handling

**Page:** `src/app/dashboard/new/page.tsx` — unified ingestion page with tabs for paste/URL/upload

### Phase 2 Test & Lint Checklist

```bash
# 1. Lint
npm run lint

# 2. Type check
npx tsc --noEmit

# 3. Unit tests for content extraction
# File: tests/features/conversations/services/content-extraction.service.test.ts
# - Test text extraction (plain string -> ExtractedContent)
# - Test URL extraction (mock HTTP response -> clean content)
# - Test PDF extraction (fixture PDF -> text)
# - Test DOCX extraction (fixture DOCX -> text)
# - Test error cases (invalid URL, corrupt file)

# 4. Unit tests for conversation service
# File: tests/features/conversations/services/conversation.service.test.ts
# - Test createFromText (mock repository, verify data shape)
# - Test createFromUrl (mock extraction + repository)
# - Test createFromFile (mock extraction + repository)

# 5. Unit tests for project service
# File: tests/features/projects/services/project.service.test.ts
# - Test CRUD operations with mocked repository
# - Test ownership validation

# 6. API integration tests
# File: tests/features/conversations/controllers/conversation.controller.test.ts
# - Test POST /api/conversations with text body -> 201
# - Test POST /api/conversations with missing fields -> 400
# - Test GET /api/conversations -> returns array
# - Test unauthenticated access -> 401

# 7. Build check
npm run build
```

### Phase 2 Review Process

- [ ] Repository layer is the ONLY layer touching Drizzle
- [ ] Service layer contains all business logic, no direct DB access
- [ ] Controller validates with Zod, delegates to service, returns proper HTTP status
- [ ] Content extraction handles all supported file types
- [ ] Error messages are user-friendly, no internal details leaked
- [ ] File upload size limits enforced (suggest 50MB max)
- [ ] URL extraction strips ads/nav using Readability
- [ ] All components use Shadcn UI primitives
- [ ] No `any` types anywhere

---

## Phase 3: Reader View

**Goal:** Display extracted content in a clean, distraction-free reader with table of contents sidebar, text settings, and click-to-navigate.

**Agent Assignment:** 2 coder agents (1 reader engine, 1 UI components), 1 reviewer agent

**Dependencies:** Phase 2 complete

### Tasks

#### Task 3.1: Content parser utility
**File:** `src/features/conversations/services/content-parser.service.ts`
- Parse extracted content into structured sections: `{ sections: Section[], sentences: Sentence[], paragraphs: Paragraph[] }`
- `Section`: `{ id, heading, level, startOffset, endOffset }`
- `Sentence`: `{ id, text, startOffset, endOffset, paragraphIndex, sectionIndex }`
- `Paragraph`: `{ id, text, startOffset, endOffset, sectionIndex }`
- Detect headings, paragraphs, lists from the raw text
- Generate unique IDs for each segment (for playback position mapping)

#### Task 3.2: Reader layout page
**File:** `src/app/dashboard/conversations/[id]/page.tsx`
- Server component: fetch conversation data
- Pass to client `ReaderView` component
- Error/loading states using Next.js conventions

#### Task 3.3: Reader view component
**File:** `src/features/conversations/components/ReaderView.tsx`
- Three-panel layout: sidebar (TOC) | main content | (future: AI chat)
- Uses `react-resizable-panels` for adjustable panels
- Sidebar is collapsible on mobile
- Clean reader pane with structured content display

#### Task 3.4: Table of contents sidebar
**File:** `src/features/conversations/components/TableOfContents.tsx`
- List of sections/headings from parsed content
- Click to scroll to section in content pane
- Highlight current section based on scroll position
- Collapsible nested headings

#### Task 3.5: Text content display
**File:** `src/features/conversations/components/ContentDisplay.tsx`
- Render paragraphs with data attributes for offset tracking
- Sentence-level spans for karaoke-style highlighting
- Click on any sentence -> emit event with sentence offset (for playback jump)
- Scroll sync: auto-scroll to currently playing sentence

#### Task 3.6: Text settings panel
**File:** `src/features/conversations/components/TextSettings.tsx`
- Font size slider (12-32px)
- Font family selector (system, serif, sans-serif, mono)
- Line spacing selector (1.0, 1.25, 1.5, 1.75, 2.0)
- Theme selector (light, dark, sepia)
- Persist settings to user_preferences via API

#### Task 3.7: Reader store (Zustand)
**File:** `src/store/reader-store.ts`
- State: `currentConversation`, `parsedContent`, `currentSentenceIndex`, `currentParagraphIndex`, `isPlaying`, `textSettings`
- Actions: `setConversation`, `setParsedContent`, `setCurrentSentence`, `jumpToOffset`, `updateTextSettings`
- Used by all reader sub-components

#### Task 3.8: Content display hooks
**File:** `src/features/conversations/hooks/useContentScroll.ts`
- Hook to sync scroll position with current sentence index
- Auto-scroll when playing, manual scroll updates current position
**File:** `src/features/conversations/hooks/useContentClick.ts`
- Hook to handle click-on-sentence -> jump playback position

#### Task 3.9: Conversation detail API
**File:** `src/app/api/conversations/[id]/route.ts`
- `GET` — return full conversation with parsed content structure
- `PATCH` — update conversation metadata (title, voice, speed)
- `DELETE` — soft delete (archive)

### Phase 3 Test & Lint Checklist

```bash
# 1. Lint
npm run lint

# 2. Type check
npx tsc --noEmit

# 3. Unit tests for content parser
# File: tests/features/conversations/services/content-parser.service.test.ts
# - Test heading detection from plain text
# - Test sentence splitting (handles abbreviations, decimal points)
# - Test paragraph splitting
# - Test offset calculation accuracy
# - Test with empty content
# - Test with single-paragraph content
# - Test with complex nested headings

# 4. Component tests (optional, use Vitest + Testing Library)
# - ReaderView renders without crash
# - TOC shows correct headings
# - TextSettings persists changes
# - Click on sentence fires correct event

# 5. Build check
npm run build
```

### Phase 3 Review Process

- [ ] Content parser correctly splits sentences (edge cases: "Dr.", "U.S.A.", numbers)
- [ ] Offsets are accurate — clicking sentence at offset N maps back to correct text
- [ ] Resizable panels work on desktop and collapse on mobile
- [ ] Text settings persist across page refreshes (stored in user preferences)
- [ ] TOC highlights current section on scroll
- [ ] Reader store follows Zustand + Immer pattern from CLAUDE.md
- [ ] No layout shifts when changing text settings
- [ ] Accessibility: keyboard navigation, screen reader labels

---

## Phase 4: TTS Playback Engine

**Goal:** Play content aloud with full audio controls, speed adjustment, voice selection, and sentence-level tracking.

**Agent Assignment:** 2 coder agents (1 TTS engine, 1 audio UI), 1 reviewer agent

**Dependencies:** Phase 3 complete

### Tasks

#### Task 4.1: TTS provider abstraction
**File:** `src/lib/tts/types.ts`
```typescript
interface TTSProvider {
  id: string
  name: string
  type: 'cloud' | 'local'
  synthesize(text: string, voiceId: string, options?: TTSOptions): Promise<AudioBuffer | ReadableStream>
  getVoices(): Promise<Voice[]>
  previewVoice(voiceId: string): Promise<AudioBuffer>
}

interface Voice {
  id: string
  name: string
  language: string
  accent: string
  gender: 'male' | 'female' | 'neutral'
  description: string
  providerId: string
  isLocal: boolean
  previewUrl?: string
}

interface TTSOptions {
  speed: number  // 0.5 - 4.0
  pitch?: number
}
```

#### Task 4.2: Web Speech API provider (built-in, free)
**File:** `src/lib/tts/providers/web-speech.provider.ts`
- Implements `TTSProvider` using browser `SpeechSynthesis` API
- Maps browser voices to `Voice` interface
- Handles rate/pitch adjustment
- Fires boundary events for sentence tracking

#### Task 4.3: Cloud TTS provider (placeholder for OpenAI/ElevenLabs)
**File:** `src/lib/tts/providers/cloud-tts.provider.ts`
- Implements `TTSProvider` interface
- Calls backend API endpoint that proxies to TTS provider
- Streams audio chunks for low-latency playback
- API route: `POST /api/tts/synthesize` — accepts text + voiceId, returns audio stream

#### Task 4.4: TTS manager service
**File:** `src/lib/tts/tts-manager.ts`
- Manages active provider selection
- Queues sentences for synthesis (pre-buffer next 2-3 sentences)
- Handles provider fallback (cloud fails -> web speech)
- Exposes: `play()`, `pause()`, `stop()`, `skipForward()`, `skipBackward()`, `setSpeed()`, `setVoice()`
- Emits events: `onSentenceStart`, `onSentenceEnd`, `onProgress`, `onComplete`, `onError`

#### Task 4.5: Audio playback engine
**File:** `src/lib/tts/audio-engine.ts`
- Uses Web Audio API for precise playback control
- Handles audio buffer queuing and gapless playback
- Speed control via `playbackRate`
- Time tracking for progress bar

#### Task 4.6: Playback store (Zustand)
**File:** `src/store/playback-store.ts`
- State: `isPlaying`, `currentSentenceIndex`, `playbackSpeed`, `currentVoiceId`, `progress`, `duration`, `buffering`
- Actions: `play`, `pause`, `togglePlay`, `setSpeed`, `setVoice`, `seekToSentence`, `seekToOffset`, `skipForward`, `skipBackward`
- Connects TTS manager events to store state

#### Task 4.7: Audio control bar component
**File:** `src/features/conversations/components/AudioControlBar.tsx`
- Fixed position bar (bottom of reader view)
- Play/Pause button (large, centered)
- Skip backward/forward buttons (sentence or 15s/30s)
- Progress bar / scrubber (draggable)
- Time elapsed / time remaining display
- Speed control dropdown (0.5x - 4.0x in 0.1x steps)
- Voice selector (opens voice browser)
- Volume control

#### Task 4.8: Speed control component
**File:** `src/features/conversations/components/SpeedControl.tsx`
- Dropdown showing current speed (e.g., "1.5x")
- Quick presets: 1.0x, 1.25x, 1.5x, 2.0x
- Fine-tune slider (0.5 - 4.0, step 0.1)
- "Set as comfort speed" button -> saves to user preferences
- Per-conversation speed memory

#### Task 4.9: Voice browser component
**File:** `src/features/conversations/components/VoiceBrowser.tsx`
- Modal/sheet listing available voices
- Filter by: language, accent, gender, provider type (cloud/local)
- 10-second preview button per voice
- Star/favorite toggle
- "Set as default" button
- Currently active voice highlighted

#### Task 4.10: Karaoke highlight sync
**File:** `src/features/conversations/hooks/useKaraokeSync.ts`
- Hook that listens to TTS manager `onSentenceStart` events
- Updates reader store `currentSentenceIndex`
- Triggers CSS class change on the active sentence element
- Smooth scroll to keep active sentence in viewport

#### Task 4.11: Keyboard shortcuts for playback
**File:** `src/features/conversations/hooks/usePlaybackShortcuts.ts`
- Space: play/pause
- Left/Right arrow: skip sentence
- Up/Down arrow: adjust speed (0.1x increments)
- M: mute/unmute
- Escape: stop playback
- Register with kbar command palette

#### Task 4.12: TTS API route
**File:** `src/app/api/tts/synthesize/route.ts`
- `POST` — accepts `{ text, voiceId, provider, speed }`
- Returns audio stream (`Content-Type: audio/mpeg`)
- Rate limiting per user
- Validate input length (max 5000 chars per request)

### Phase 4 Test & Lint Checklist

```bash
# 1. Lint
npm run lint

# 2. Type check
npx tsc --noEmit

# 3. Unit tests for TTS manager
# File: tests/lib/tts/tts-manager.test.ts
# - Test sentence queuing and pre-buffering
# - Test speed change during playback
# - Test voice switching
# - Test skip forward/backward
# - Test provider fallback

# 4. Unit tests for audio engine
# File: tests/lib/tts/audio-engine.test.ts
# - Test play/pause/stop state transitions
# - Test speed adjustment
# - Test progress calculation

# 5. Unit tests for Web Speech provider
# File: tests/lib/tts/providers/web-speech.provider.test.ts
# - Test voice listing
# - Test synthesis call
# - Test boundary event mapping

# 6. Component tests
# - AudioControlBar renders all controls
# - Speed control shows correct increments
# - Keyboard shortcuts fire correct actions

# 7. API tests
# File: tests/app/api/tts/synthesize.test.ts
# - Test valid request -> audio response
# - Test missing fields -> 400
# - Test oversized text -> 400
# - Test unauthenticated -> 401

# 8. Build check
npm run build
```

### Phase 4 Review Process

- [ ] TTSProvider interface is generic enough for any provider
- [ ] Web Speech API provider works cross-browser (Chrome, Firefox, Safari)
- [ ] Sentence pre-buffering prevents gaps between sentences
- [ ] Speed control persists per-conversation
- [ ] Audio control bar is responsive (stacks controls on mobile)
- [ ] Keyboard shortcuts don't conflict with browser defaults
- [ ] No memory leaks from audio buffers (proper cleanup on unmount)
- [ ] Voice browser loads quickly (lazy load voice list)
- [ ] Karaoke sync has < 100ms latency

---

## Phase 5: Playback Persistence

**Goal:** Save exact playback position server-side, resume seamlessly across sessions and devices.

**Agent Assignment:** 1 coder agent, 1 reviewer agent

**Dependencies:** Phase 4 complete

### Tasks

#### Task 5.1: Playback position repository
**File:** `src/features/conversations/repositories/playback-position.repository.ts`
- `upsert(data: { conversationId, userId, contentType, position, sentenceIndex, paragraphIndex, percentage }): Promise<PlaybackPosition>`
- `findByConversationId(conversationId: string, userId: string): Promise<PlaybackPosition | null>`
- `findByUserId(userId: string): Promise<PlaybackPosition[]>` (for dashboard resume cards)

#### Task 5.2: Playback position service
**File:** `src/features/conversations/services/playback-position.service.ts`
- `savePosition(userId, conversationId, positionData): Promise<void>` — debounced (save at most every 5 seconds)
- `getPosition(userId, conversationId): Promise<PlaybackPosition | null>`
- `updateConversationProgress(conversationId, percentage): Promise<void>` — updates conversation.readingProgress and status

#### Task 5.3: Playback position API
**File:** `src/app/api/conversations/[id]/position/route.ts`
- `GET` — return saved position for conversation
- `PUT` — update position (called by heartbeat)

#### Task 5.4: Position save heartbeat hook
**File:** `src/features/conversations/hooks/usePositionHeartbeat.ts`
- Sends position update every 30 seconds during active playback
- Sends immediately on pause/stop
- Sends on `beforeunload` / `visibilitychange` events
- Uses debounced API call to prevent flooding

#### Task 5.5: Resume playback on load
**File:** Update `src/app/dashboard/conversations/[id]/page.tsx`
- On page load, fetch saved position from API
- Initialize TTS manager at saved sentence index
- Show "Resume from X%" prompt if position exists
- Auto-resume option in user preferences

#### Task 5.6: Conversation progress display
**File:** `src/features/conversations/components/ConversationCard.tsx`
- Card component showing: title, source, progress bar, status badge, last listened date
- Progress bar shows `readingProgress` percentage
- Status badge: "Unread" / "42% complete" / "Completed"

#### Task 5.7: Dashboard resume section
**File:** `src/features/conversations/components/ResumeSection.tsx`
- "Continue Listening" section on dashboard
- Shows top 3 in-progress conversations with progress
- One-click resume -> navigates to reader with playback auto-start

### Phase 5 Test & Lint Checklist

```bash
# 1. Lint
npm run lint

# 2. Type check
npx tsc --noEmit

# 3. Unit tests for playback position service
# File: tests/features/conversations/services/playback-position.service.test.ts
# - Test save position (mock repository)
# - Test debounce (multiple rapid saves -> single DB call)
# - Test conversation progress update triggers status change

# 4. API tests
# File: tests/app/api/conversations/[id]/position.test.ts
# - Test GET returns saved position
# - Test PUT updates position
# - Test GET with no saved position -> null
# - Test unauthorized access -> 401

# 5. Hook tests
# - Test heartbeat fires at correct interval
# - Test heartbeat stops when not playing
# - Test beforeunload triggers save

# 6. Build check
npm run build
```

### Phase 5 Review Process

- [ ] Position saves are debounced (no flooding the API)
- [ ] `beforeunload` fires synchronously (use `navigator.sendBeacon`)
- [ ] Progress percentage is accurate
- [ ] Resume works after browser refresh, new tab, different device
- [ ] Conversation status transitions: unread -> in_progress -> completed
- [ ] ConversationCard shows correct real-time progress
- [ ] No race conditions between heartbeat saves and manual seeks

---

## Phase 6: AI Summarization

**Goal:** Generate summaries at different levels (brief, medium, detailed, custom) and make them listenable.

**Agent Assignment:** 1 coder agent (backend), 1 coder agent (frontend), 1 reviewer agent

**Dependencies:** Phase 2 complete (needs conversations with content)

### Tasks

#### Task 6.1: AI provider abstraction
**File:** `src/lib/ai/types.ts`
```typescript
interface AIProvider {
  summarize(content: string, level: SummaryLevel, customPrompt?: string): Promise<string>
  askQuestion(content: string, question: string): Promise<string>
  extractKeyPoints(content: string, count?: number): Promise<string[]>
  translate(content: string, targetLanguage: string): Promise<string>
  simplify(content: string, level: string): Promise<string>
}
type SummaryLevel = 'brief' | 'medium' | 'detailed' | 'custom'
```

#### Task 6.2: OpenAI provider implementation
**File:** `src/lib/ai/providers/openai.provider.ts`
- Implements `AIProvider` using OpenAI API (or compatible API)
- Structured prompts for each summary level
- Token management (chunk long content if needed)
- Streaming support for real-time response display

#### Task 6.3: Summary repository
**File:** `src/features/conversations/repositories/summary.repository.ts`
- `create(data: NewSummary): Promise<Summary>`
- `findByConversationId(conversationId: string): Promise<Summary[]>`
- `findById(id: string): Promise<Summary | null>`
- `delete(id: string): Promise<boolean>`

#### Task 6.4: Summary service
**File:** `src/features/conversations/services/summary.service.ts`
- `generateSummary(conversationId: string, level: SummaryLevel, customPrompt?: string): Promise<Summary>`
- `getSummaries(conversationId: string): Promise<Summary[]>`
- `regenerateSummary(summaryId: string): Promise<Summary>`
- `deleteSummary(summaryId: string): Promise<boolean>`
- Business logic: fetch conversation content, call AI provider, store result

#### Task 6.5: Summary API routes
**File:** `src/app/api/conversations/[id]/summaries/route.ts`
- `POST` — generate new summary (body: `{ level, customPrompt? }`)
- `GET` — list all summaries for conversation

**File:** `src/app/api/conversations/[id]/summaries/[summaryId]/route.ts`
- `GET` — get specific summary
- `DELETE` — delete summary
- `POST` (regenerate) — regenerate the summary

#### Task 6.6: Summary panel component
**File:** `src/features/conversations/components/SummaryPanel.tsx`
- Shows in reader sidebar (tab alongside TOC)
- Quick-generate buttons: Brief | Medium | Detailed
- Custom prompt input field
- List of existing summaries with labels
- Click summary -> switch content display to summary text
- "Back to Original" button

#### Task 6.7: Summary content view
**File:** `src/features/conversations/components/SummaryView.tsx`
- Displays summary content in the same reader format
- Playable via TTS (same audio control bar)
- Separate playback position tracking (contentType: `summary_{id}`)
- Visual indicator that user is viewing a summary, not original

#### Task 6.8: Streaming summary generation UI
**File:** `src/features/conversations/components/SummaryGenerating.tsx`
- Loading state while AI generates summary
- Stream tokens as they arrive (display progressively)
- Cancel button
- Error state with retry

### Phase 6 Test & Lint Checklist

```bash
# 1. Lint
npm run lint

# 2. Type check
npx tsc --noEmit

# 3. Unit tests for AI provider
# File: tests/lib/ai/providers/openai.provider.test.ts
# - Test summarize with each level (mock API)
# - Test token chunking for long content
# - Test error handling (API failure, rate limit)

# 4. Unit tests for summary service
# File: tests/features/conversations/services/summary.service.test.ts
# - Test generateSummary (mock AI provider + repository)
# - Test regenerateSummary
# - Test getSummaries returns all levels

# 5. API tests
# File: tests/app/api/conversations/[id]/summaries.test.ts
# - Test POST generates summary -> 201
# - Test GET returns list
# - Test DELETE removes summary
# - Test invalid level -> 400
# - Test nonexistent conversation -> 404

# 6. Build check
npm run build
```

### Phase 6 Review Process

- [ ] AI provider is abstracted — easy to swap OpenAI for another provider
- [ ] Prompts for each level produce meaningfully different outputs
- [ ] Long content is chunked correctly (no lost text)
- [ ] Summary can be played with same TTS controls as original
- [ ] Summary has its own playback position (doesn't overwrite original position)
- [ ] Custom prompt is sanitized (no prompt injection)
- [ ] Streaming works without UI flicker
- [ ] API keys stored in env vars, never exposed to client

---

## Phase 7: AI Content Interaction

**Goal:** Chat with content (Q&A), extract key points, glossary, translation, simplification, comparison.

**Agent Assignment:** 1 coder agent (backend), 1 coder agent (frontend), 1 reviewer agent

**Dependencies:** Phase 6 complete (reuses AI provider)

### Tasks

#### Task 7.1: AI interaction repository
**File:** `src/features/conversations/repositories/ai-interaction.repository.ts`
- `create(data: NewAIInteraction): Promise<AIInteraction>`
- `findByConversationId(conversationId: string): Promise<AIInteraction[]>`
- `findByType(conversationId: string, type: string): Promise<AIInteraction[]>`

#### Task 7.2: AI interaction service
**File:** `src/features/conversations/services/ai-interaction.service.ts`
- `askQuestion(conversationId: string, userId: string, question: string): Promise<AIInteraction>`
- `extractKeyPoints(conversationId: string, userId: string, count?: number): Promise<AIInteraction>`
- `generateGlossary(conversationId: string, userId: string): Promise<AIInteraction>`
- `translate(conversationId: string, userId: string, targetLanguage: string): Promise<AIInteraction>`
- `simplify(conversationId: string, userId: string, level: string): Promise<AIInteraction>`
- `compare(projectId: string, userId: string, conversationIds: string[]): Promise<AIInteraction>`

#### Task 7.3: AI interaction API routes
**File:** `src/app/api/conversations/[id]/ai/route.ts`
- `POST` — body: `{ type: 'question' | 'key_points' | 'glossary' | 'translation' | 'simplification', prompt, options? }`
- `GET` — list all AI interactions for conversation

**File:** `src/app/api/projects/[id]/ai/compare/route.ts`
- `POST` — body: `{ conversationIds: string[] }` — cross-conversation comparison

#### Task 7.4: AI chat panel component
**File:** `src/features/conversations/components/AIChatPanel.tsx`
- Chat-style UI in reader sidebar (third tab)
- Message bubbles: user question + AI answer
- Input field at bottom with send button
- "Read Aloud" button on each AI response
- History of previous questions

#### Task 7.5: Quick actions toolbar
**File:** `src/features/conversations/components/AIQuickActions.tsx`
- Row of action buttons above chat: "Key Points" | "Glossary" | "Simplify" | "Translate"
- Each triggers the corresponding AI interaction
- Results display inline in the chat panel

#### Task 7.6: Context menu for text selection
**File:** `src/features/conversations/components/TextSelectionMenu.tsx`
- When user selects text in the reader, a floating menu appears
- Options: "Define this", "Explain in context", "Translate", "Highlight"
- AI responses shown in a popover or added to chat panel

#### Task 7.7: Key points display
**File:** `src/features/conversations/components/KeyPointsList.tsx`
- Bulleted list of extracted key takeaways
- Each point is playable (click to read aloud)
- Collapsible with "Show more/less"

#### Task 7.8: Glossary display
**File:** `src/features/conversations/components/GlossaryView.tsx`
- Alphabetically sorted list of terms + definitions
- Click term to jump to its location in content
- Searchable

#### Task 7.9: Translation view
**File:** `src/features/conversations/components/TranslationView.tsx`
- Language selector dropdown
- Side-by-side or replace view
- Playable in target language with appropriate voice
- Save translation as a conversation variant

### Phase 7 Test & Lint Checklist

```bash
# 1. Lint
npm run lint

# 2. Type check
npx tsc --noEmit

# 3. Unit tests for AI interaction service
# File: tests/features/conversations/services/ai-interaction.service.test.ts
# - Test askQuestion (mock AI provider)
# - Test extractKeyPoints returns array
# - Test generateGlossary returns term-definition pairs
# - Test translate returns translated content
# - Test simplify changes reading level
# - Test compare works across multiple conversations

# 4. API tests
# File: tests/app/api/conversations/[id]/ai.test.ts
# - Test each interaction type -> 201
# - Test GET history -> returns ordered list
# - Test invalid type -> 400
# - Test missing content -> 404

# 5. Build check
npm run build
```

### Phase 7 Review Process

- [ ] AI responses are scoped to document content (no hallucination about unrelated topics)
- [ ] Chat history persists across page refreshes (stored in DB)
- [ ] "Read Aloud" on AI responses uses same TTS pipeline
- [ ] Text selection menu doesn't interfere with highlight feature
- [ ] Glossary terms link back to correct positions in content
- [ ] Translation uses appropriate voice for target language
- [ ] Comparison feature only works with conversations in same project
- [ ] Rate limiting on AI endpoints

---

## Phase 8: Highlights, Bookmarks & Notes

**Goal:** Users can highlight text, add bookmarks, write notes, and export their annotations.

**Agent Assignment:** 1 coder agent, 1 reviewer agent

**Dependencies:** Phase 3 complete (needs reader view)

### Tasks

#### Task 8.1: Highlight repository
**File:** `src/features/conversations/repositories/highlight.repository.ts`
- CRUD for highlights table
- `findByConversationId(conversationId: string): Promise<Highlight[]>`

#### Task 8.2: Bookmark repository
**File:** `src/features/conversations/repositories/bookmark.repository.ts`
- CRUD for bookmarks table
- `findByConversationId(conversationId: string): Promise<Bookmark[]>`

#### Task 8.3: Annotation service
**File:** `src/features/conversations/services/annotation.service.ts`
- `createHighlight(userId, conversationId, startOffset, endOffset, selectedText, color?, note?): Promise<Highlight>`
- `createBookmark(userId, conversationId, position, label): Promise<Bookmark>`
- `getAnnotations(conversationId, userId): Promise<{ highlights: Highlight[], bookmarks: Bookmark[] }>`
- `updateHighlight(id, data): Promise<Highlight>`
- `deleteHighlight(id): Promise<boolean>`
- `deleteBookmark(id): Promise<boolean>`
- `exportAnnotations(conversationId, userId, format: 'markdown' | 'text' | 'json'): Promise<string>`

#### Task 8.4: Annotation API routes
**File:** `src/app/api/conversations/[id]/highlights/route.ts`
- `POST` — create highlight
- `GET` — list highlights

**File:** `src/app/api/conversations/[id]/bookmarks/route.ts`
- `POST` — create bookmark
- `GET` — list bookmarks

**File:** `src/app/api/conversations/[id]/annotations/export/route.ts`
- `GET?format=markdown` — export annotations

#### Task 8.5: Highlight rendering in reader
**File:** Update `src/features/conversations/components/ContentDisplay.tsx`
- Overlay highlights on text using absolute positioning or `<mark>` tags
- Multiple highlight colors
- Click highlight to see/edit note
- Right-click to delete highlight

#### Task 8.6: Highlight creation flow
**File:** `src/features/conversations/components/HighlightMenu.tsx`
- On text selection, show floating toolbar: color picker + "Add Note" + "Highlight"
- Color options: yellow, green, blue, pink, purple
- Note input popup after highlight creation

#### Task 8.7: Bookmarks sidebar
**File:** `src/features/conversations/components/BookmarksList.tsx`
- List of user-defined bookmarks for current conversation
- Click to jump to position
- Rename/delete bookmark
- "Add Bookmark Here" button (bookmarks current playback position)

#### Task 8.8: Notes view page
**File:** `src/app/dashboard/conversations/[id]/notes/page.tsx`
- Dedicated page showing all highlights + notes + bookmarks in order
- Each item shows: text excerpt, note, color, position
- "Play Highlights" button -> reads only highlighted passages via TTS
- Export button (Markdown, PDF, plain text)

### Phase 8 Test & Lint Checklist

```bash
# 1. Lint
npm run lint

# 2. Type check
npx tsc --noEmit

# 3. Unit tests for annotation service
# File: tests/features/conversations/services/annotation.service.test.ts
# - Test create highlight with offsets
# - Test create bookmark
# - Test export as markdown (correct format)
# - Test export as plain text
# - Test delete operations

# 4. API tests
# - Test POST highlight -> 201
# - Test GET highlights returns array
# - Test POST bookmark -> 201
# - Test export endpoint returns correct format
# - Test unauthorized access -> 401

# 5. Build check
npm run build
```

### Phase 8 Review Process

- [ ] Highlights render correctly with overlapping regions
- [ ] Highlight offsets map accurately to original text
- [ ] Multiple highlight colors render distinctly in all themes (light/dark/sepia)
- [ ] Notes are editable after creation
- [ ] Bookmarks jump to exact position (sentence-level accuracy)
- [ ] Export produces clean, well-formatted Markdown
- [ ] "Play Highlights" mode works with TTS engine
- [ ] No data loss on rapid highlight creation

---

## Phase 9: Project & Conversation Management

**Goal:** Full CRUD for projects and conversations, sorting, filtering, search, archive, drag-and-drop between projects.

**Agent Assignment:** 1 coder agent (backend), 1 coder agent (frontend), 1 reviewer agent

**Dependencies:** Phase 1 complete

### Tasks

#### Task 9.1: Projects dashboard page
**File:** `src/app/dashboard/projects/page.tsx`
- List all user projects as cards
- Each card: name, color, conversation count, total listening time, completion rate
- Create new project button -> modal with name + description + color
- Archive/delete project actions

#### Task 9.2: Project detail page
**File:** `src/app/dashboard/projects/[id]/page.tsx`
- Shows all conversations in project
- Uses ConversationCard component from Phase 5
- Sort by: date added, last played, progress, title
- Filter by: status (unread/in_progress/completed), source type
- Search conversations by title/content

#### Task 9.3: Conversation list with data table
**File:** `src/features/conversations/components/ConversationDataTable.tsx`
- Uses existing data-table infrastructure from `src/components/ui/table/`
- Columns: title, source, status, progress, last listened, date added
- Sortable headers, faceted filters
- Bulk actions: archive, delete, move to project

#### Task 9.4: Move conversation between projects
**File:** `src/features/conversations/components/MoveConversationDialog.tsx`
- Modal showing project list
- Select target project, confirm move
- API: `PATCH /api/conversations/[id]` with `{ projectId: newProjectId }`

#### Task 9.5: Full-text search API
**File:** `src/app/api/search/route.ts`
- `GET?q=searchterm` — searches across conversation titles and content
- Returns: matching conversations with highlighted snippets
- Uses PostgreSQL `tsvector` / `tsquery` or `ILIKE` for simplicity

#### Task 9.6: Search UI component
**File:** `src/features/conversations/components/GlobalSearch.tsx`
- Search input in header (integrates with existing SearchInput component)
- Dropdown results with conversation title, snippet, project name
- Click result -> navigate to conversation reader

#### Task 9.7: Dashboard home page
**File:** Update `src/app/dashboard/page.tsx`
- "Continue Listening" section (from Phase 5)
- Recent conversations
- Projects overview cards
- Quick add button (floating action button or prominent CTA)
- Stats: total conversations, total listening time, completed this week

### Phase 9 Test & Lint Checklist

```bash
# 1. Lint
npm run lint

# 2. Type check
npx tsc --noEmit

# 3. Unit tests for search
# File: tests/app/api/search.test.ts
# - Test search with matching term -> results
# - Test search with no match -> empty array
# - Test search respects user ownership (can't see other users' content)

# 4. Component tests
# - Data table renders conversations
# - Sort changes order
# - Filter reduces visible items
# - Move dialog updates project

# 5. Build check
npm run build
```

### Phase 9 Review Process

- [ ] Project CRUD respects user ownership
- [ ] Conversation move updates projectId atomically
- [ ] Search is fast (< 500ms for typical queries)
- [ ] Search only returns user's own content
- [ ] Data table is responsive on mobile (card view fallback)
- [ ] Dashboard loads quickly (lazy load sections)
- [ ] Drag-and-drop has clear visual feedback
- [ ] Archive doesn't delete data (reversible)

---

## Phase 10: User Settings & Profile

**Goal:** User profile management, global preferences, usage dashboard, OAuth.

**Agent Assignment:** 1 coder agent, 1 reviewer agent

**Dependencies:** Phase 1 complete

### Tasks

#### Task 10.1: User preferences repository
**File:** `src/features/settings/repositories/user-preferences.repository.ts`
- `findByUserId(userId: string): Promise<UserPreference | null>`
- `upsert(userId: string, data: Partial<NewUserPreference>): Promise<UserPreference>`

#### Task 10.2: Settings service
**File:** `src/features/settings/services/settings.service.ts`
- `getPreferences(userId): Promise<UserPreference>`
- `updatePreferences(userId, data): Promise<UserPreference>`
- `getUserProfile(userId): Promise<User>`
- `updateProfile(userId, data): Promise<User>`
- `deleteAccount(userId): Promise<void>` — cascading delete all data

#### Task 10.3: Settings API routes
**File:** `src/app/api/settings/preferences/route.ts`
- `GET` — get user preferences
- `PUT` — update preferences

**File:** `src/app/api/settings/profile/route.ts`
- `GET` — get profile
- `PUT` — update profile (name, email)

**File:** `src/app/api/settings/account/route.ts`
- `DELETE` — delete account (requires confirmation)

#### Task 10.4: Settings page
**File:** `src/app/dashboard/settings/page.tsx`
- Tabs: Profile | Preferences | Account
- Profile tab: name, email, avatar upload
- Preferences tab: default voice, speed, theme, font, line spacing, daily goal
- Account tab: change password, export data, delete account

#### Task 10.5: Usage dashboard component
**File:** `src/features/settings/components/UsageDashboard.tsx`
- Total listening time (all time, this week, this month)
- Documents completed
- Current streak (consecutive days with listening activity)
- Average speed
- Chart: listening time per day (last 30 days) using recharts

#### Task 10.6: Google OAuth integration
**File:** `src/lib/auth/oauth.ts`
- Google OAuth flow using `next-auth` or manual OAuth2
- Link/unlink Google account
- Auto-create account on first OAuth login
- Merge with existing account if email matches

### Phase 10 Test & Lint Checklist

```bash
# 1. Lint
npm run lint

# 2. Type check
npx tsc --noEmit

# 3. Unit tests
# File: tests/features/settings/services/settings.service.test.ts
# - Test getPreferences returns defaults for new user
# - Test updatePreferences merges correctly
# - Test deleteAccount cascades (mock repository)
# - Test profile update validates email uniqueness

# 4. API tests
# - Test GET/PUT preferences
# - Test GET/PUT profile
# - Test DELETE account requires auth
# - Test OAuth callback creates user

# 5. Build check
npm run build
```

### Phase 10 Review Process

- [ ] Account deletion is irreversible and clearly communicated
- [ ] Data export includes all user content
- [ ] OAuth doesn't expose tokens to client
- [ ] Preferences load on app init and apply globally
- [ ] Usage stats are accurate
- [ ] Password change requires current password verification
- [ ] Email change requires re-verification

---

## Phase 11: Sharing & Collaboration

**Goal:** Share conversations via links, shared projects between users.

**Agent Assignment:** 1 coder agent, 1 reviewer agent

**Dependencies:** Phase 9 complete

### Tasks

#### Task 11.1: Shared links schema
**File:** `src/lib/db/schemas/shared-links.ts`
```
Table: shared_links
- id: uuid (PK)
- conversationId: uuid (FK)
- createdByUserId: uuid (FK)
- token: text (UNIQUE, NOT NULL) — random secure token
- isActive: boolean (default true)
- expiresAt: timestamp (nullable)
- createdAt: timestamp (default now)
```

#### Task 11.2: Project members schema
**File:** `src/lib/db/schemas/project-members.ts`
```
Table: project_members
- id: uuid (PK)
- projectId: uuid (FK)
- userId: uuid (FK)
- role: text (default 'viewer') — 'viewer' | 'editor' | 'admin'
- invitedByUserId: uuid (FK)
- createdAt: timestamp (default now)
```

#### Task 11.3: Sharing service
**File:** `src/features/sharing/services/sharing.service.ts`
- `createShareLink(conversationId, userId, expiresAt?): Promise<SharedLink>`
- `getSharedConversation(token): Promise<Conversation | null>`
- `revokeShareLink(id, userId): Promise<void>`
- `inviteToProject(projectId, inviterUserId, inviteeEmail, role): Promise<ProjectMember>`
- `removeFromProject(projectId, userId, memberId): Promise<void>`

#### Task 11.4: Sharing API routes
**File:** `src/app/api/conversations/[id]/share/route.ts`
- `POST` — generate share link
- `DELETE` — revoke share link

**File:** `src/app/api/shared/[token]/route.ts`
- `GET` — public endpoint, returns conversation content (read-only)

**File:** `src/app/api/projects/[id]/members/route.ts`
- `POST` — invite member
- `GET` — list members
- `DELETE` — remove member

#### Task 11.5: Share dialog component
**File:** `src/features/sharing/components/ShareDialog.tsx`
- Modal with "Share Link" tab and "Invite People" tab
- Share Link: generate/copy link, set expiry, revoke
- Invite: email input, role selector, send invite

#### Task 11.6: Public reader view
**File:** `src/app/shared/[token]/page.tsx`
- Read-only reader view (no auth required)
- Full content display with TTS playback
- "Sign up to save" CTA
- No editing, highlighting, or AI features

### Phase 11 Test & Lint Checklist

```bash
# 1. Lint
npm run lint

# 2. Type check
npx tsc --noEmit

# 3. Unit tests
# File: tests/features/sharing/services/sharing.service.test.ts
# - Test create share link generates unique token
# - Test expired link returns null
# - Test revoked link returns null
# - Test invite creates project member
# - Test only project admin can invite

# 4. API tests
# - Test shared/[token] returns content without auth
# - Test invalid token -> 404
# - Test expired token -> 410
# - Test invite sends notification (mock)

# 5. Security tests
# - Shared link token is cryptographically random
# - No data leakage in public view (user info, other conversations)
# - Rate limiting on public endpoint

# 6. Build check
npm run build
```

### Phase 11 Review Process

- [ ] Share tokens are cryptographically secure (min 32 bytes)
- [ ] Public view leaks no private user data
- [ ] Expired links return proper error (410 Gone)
- [ ] Project invitation validates email format
- [ ] Role-based access: viewers can't edit, editors can't delete
- [ ] Revoking link immediately blocks access

---

## Phase 12: Advanced Features

**Goal:** Reading queue, podcast export, focus mode, flashcards, smart chapter detection, auto-tagging.

**Agent Assignment:** 2 coder agents (parallel work), 1 reviewer agent

**Dependencies:** Phases 4-7 complete

### Tasks

#### Task 12.1: Reading queue
**File:** `src/features/queue/` — new feature module
- `src/lib/db/schemas/queue-items.ts` — table: queue_items (userId, conversationId, position, createdAt)
- Service: add to queue, reorder, remove, get next
- UI: queue sidebar panel, drag-to-reorder, auto-advance to next on completion
- API: `GET/POST/PUT/DELETE /api/queue`

#### Task 12.2: Podcast-style export
**File:** `src/features/export/services/audio-export.service.ts`
- Generate full audio file (MP3) from conversation or summary
- Use TTS engine to synthesize entire content
- Progress indicator for long documents
- API: `POST /api/conversations/[id]/export/audio` -> returns download link
- UI: export button in reader toolbar, format selector (MP3/WAV)

#### Task 12.3: Focus mode
**File:** `src/features/focus/components/FocusMode.tsx`
- Full-screen overlay mode: only reader text + audio controls
- Hides sidebar, header, navigation
- Optional ambient sound selector (lo-fi, rain, white noise, silence)
- Ambient sounds served as static audio files or via Web Audio oscillator
- Toggle via keyboard shortcut (F) or button
- Timer option: "Focus for 25 minutes" (Pomodoro-style)

#### Task 12.4: Flashcard generation
**File:** `src/features/flashcards/` — new feature module
- `src/lib/db/schemas/flashcards.ts` — table: flashcards (conversationId, userId, front, back, createdAt)
- Service: generate flashcards from content via AI, CRUD operations
- UI: flashcard viewer (flip animation), "Generate Flashcards" button in AI panel
- Export to Anki format (.apkg or CSV)
- API: `GET/POST/DELETE /api/conversations/[id]/flashcards`

#### Task 12.5: Smart chapter detection
**File:** `src/features/conversations/services/chapter-detection.service.ts`
- For content without headings, use AI to detect topic shifts
- Generate chapter titles and boundaries
- Integrate with TOC sidebar (auto-populate sections)
- Run automatically on content ingestion if no headings detected

#### Task 12.6: Auto-tagging
**File:** `src/lib/db/schemas/tags.ts` + `src/lib/db/schemas/conversation-tags.ts`
- Tables: tags (id, name, type) + conversation_tags (conversationId, tagId)
- Service: auto-tag on ingestion using AI (topics, entities, categories)
- UI: tag display on conversation cards, filter by tag in project view
- Manual tag editing

#### Task 12.7: Listening analytics dashboard
**File:** `src/features/analytics/components/AnalyticsDashboard.tsx`
- Total hours listened (with trend)
- Average speed over time
- Documents per week/month chart
- Most active listening times (heatmap)
- Genre/topic breakdown (pie chart) using auto-tags
- Uses recharts library (already installed)

#### Task 12.8: Daily digest
**File:** `src/features/digest/services/digest.service.ts`
- Select top unread/in-progress content across projects
- Generate 5-minute spoken digest summary via AI
- Schedule via cron or on-demand
- API: `GET /api/digest` -> returns digest content
- UI: "Morning Briefing" card on dashboard

#### Task 12.9: Browser extension placeholder
**File:** `docs/browser-extension-spec.md`
- Architecture spec for "Send to VoiceReader" browser extension
- API endpoint: `POST /api/conversations/quick-add` — accepts URL, returns conversation ID
- Auth via API key stored in extension settings

#### Task 12.10: Content recommendations (stub)
**File:** `src/features/recommendations/services/recommendation.service.ts`
- Stub service that analyzes user's content tags and suggests related public content
- Returns placeholder data for now
- UI: "You might like" section on dashboard (Phase 1 of recommendation engine)

### Phase 12 Test & Lint Checklist

```bash
# 1. Lint
npm run lint

# 2. Type check
npx tsc --noEmit

# 3. Unit tests per feature
# - Queue: add/remove/reorder, auto-advance
# - Audio export: generates valid MP3 (mock TTS)
# - Flashcards: generate from content, export format
# - Chapter detection: splits content correctly
# - Auto-tagging: returns relevant tags
# - Analytics: calculates stats correctly

# 4. Integration tests
# - Queue API CRUD operations
# - Audio export endpoint returns file
# - Flashcard API CRUD operations

# 5. Build check
npm run build

# 6. Full lint strict check
npm run lint:strict
```

### Phase 12 Review Process

- [ ] Queue auto-advances seamlessly (no gap between conversations)
- [ ] Audio export handles long documents (chunked processing)
- [ ] Focus mode properly cleans up on exit (restores UI state)
- [ ] Flashcard generation produces meaningful Q&A pairs
- [ ] Chapter detection doesn't run on already-structured content
- [ ] Auto-tags are relevant and not excessive (max 10 per conversation)
- [ ] Analytics queries are performant (indexed, aggregated)
- [ ] No new packages without justification

---

## Agent Team Configuration

### Team Structure (Hierarchical)

```
Lead Agent (Coordinator)
├── DB Agent (Phases 1, schema changes in all phases)
├── Backend Agent A (Phases 2, 4, 6, 8)
├── Backend Agent B (Phases 5, 7, 10, 11)
├── Frontend Agent A (Phases 3, 9)
├── Frontend Agent B (Phases 4 UI, 8 UI, 12)
└── Review Agent (All phases)
```

### Agent Instructions

**Every agent MUST:**
1. Read CLAUDE.md before starting any task
2. Read the file before editing it
3. Follow Controller -> Service -> Repository pattern
4. Use Zustand + Immer for state (with selectors)
5. Use Zod for all API input validation
6. Never use `any` or `unknown` types
7. Keep files under 500 lines
8. Export inferred types from every schema
9. Run `npm run lint` after every file change
10. Run `npx tsc --noEmit` after every phase
11. Run `npm run build` as final phase check

**Lead Agent MUST:**
1. Create all tasks before spawning agents
2. Assign tasks respecting phase dependencies
3. Run test/lint checklist after each phase completes
4. Do NOT proceed to next phase until review checklist passes
5. Collect all agent outputs before providing phase summary

### Dependency Graph

```
Phase 1 (DB)
├── Phase 2 (Ingestion)
│   ├── Phase 3 (Reader)
│   │   ├── Phase 4 (TTS)
│   │   │   ├── Phase 5 (Persistence)
│   │   │   └── Phase 12 (Advanced) [partial]
│   │   └── Phase 8 (Annotations)
│   └── Phase 6 (Summarization)
│       └── Phase 7 (AI Interaction)
├── Phase 9 (Management)
│   └── Phase 11 (Sharing)
└── Phase 10 (Settings)
```

### Parallel Execution Opportunities

| Parallel Group | Phases | Condition |
|----------------|--------|-----------|
| Group A | 2 + 9 + 10 | After Phase 1 complete |
| Group B | 3 + 6 | After Phase 2 complete |
| Group C | 4 + 8 | After Phase 3 complete |
| Group D | 5 + 7 | After Phases 4 + 6 complete |
| Group E | 11 + 12 | After Phase 9 + relevant dependencies |

### Quality Gates

Each phase must pass these gates before the next phase begins:

| Gate | Command | Pass Criteria |
|------|---------|---------------|
| Lint | `npm run lint` | 0 errors |
| Types | `npx tsc --noEmit` | 0 errors |
| Tests | `npm test` | All pass |
| Build | `npm run build` | Success |
| Review | Manual checklist | All items checked |

---

## File Index (All New Files)

### Database Schemas (`src/lib/db/schemas/`)
- `projects.ts`
- `conversations.ts`
- `playback-positions.ts`
- `summaries.ts`
- `highlights.ts`
- `bookmarks.ts`
- `ai-interactions.ts`
- `user-preferences.ts`
- `shared-links.ts`
- `project-members.ts`
- `queue-items.ts`
- `tags.ts`
- `conversation-tags.ts`
- `flashcards.ts`
- `relations.ts`
- `index.ts`

### Feature Modules (`src/features/`)
- `conversations/` — repositories, services, controllers, components, hooks
- `projects/` — repositories, services, controllers, components
- `settings/` — repositories, services, components
- `sharing/` — services, components
- `queue/` — services, components
- `export/` — services
- `flashcards/` — services, components
- `analytics/` — components
- `digest/` — services
- `focus/` — components
- `recommendations/` — services

### Stores (`src/store/`)
- `reader-store.ts`
- `playback-store.ts`

### Libraries (`src/lib/`)
- `tts/types.ts`
- `tts/tts-manager.ts`
- `tts/audio-engine.ts`
- `tts/providers/web-speech.provider.ts`
- `tts/providers/cloud-tts.provider.ts`
- `ai/types.ts`
- `ai/providers/openai.provider.ts`

### API Routes (`src/app/api/`)
- `conversations/route.ts`
- `conversations/[id]/route.ts`
- `conversations/[id]/position/route.ts`
- `conversations/[id]/summaries/route.ts`
- `conversations/[id]/summaries/[summaryId]/route.ts`
- `conversations/[id]/ai/route.ts`
- `conversations/[id]/highlights/route.ts`
- `conversations/[id]/bookmarks/route.ts`
- `conversations/[id]/annotations/export/route.ts`
- `conversations/[id]/share/route.ts`
- `conversations/[id]/export/audio/route.ts`
- `conversations/[id]/flashcards/route.ts`
- `projects/route.ts`
- `projects/[id]/route.ts`
- `projects/[id]/members/route.ts`
- `projects/[id]/ai/compare/route.ts`
- `settings/preferences/route.ts`
- `settings/profile/route.ts`
- `settings/account/route.ts`
- `search/route.ts`
- `tts/synthesize/route.ts`
- `queue/route.ts`
- `digest/route.ts`
- `shared/[token]/route.ts`

### Pages (`src/app/dashboard/`)
- `page.tsx` (updated)
- `new/page.tsx`
- `projects/page.tsx`
- `projects/[id]/page.tsx`
- `conversations/[id]/page.tsx`
- `conversations/[id]/notes/page.tsx`
- `settings/page.tsx`
- `shared/[token]/page.tsx` (public, no auth)
