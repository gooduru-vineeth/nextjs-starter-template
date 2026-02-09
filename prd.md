# Product Requirements Document: VoiceReader — Universal Text-to-Speech Platform

---

## 1. Vision & Purpose

VoiceReader is a platform where anyone can turn any written content — a pasted paragraph, a PDF, a blog post link, or an entire book — into a natural, human-like listening experience. It is the "Spotify for reading." Users don't just hit play; they navigate, summarize, customize, and pick up right where they left off, across devices, across sessions, forever.

The core promise: **Paste anything. Listen anywhere. Never lose your place.**

---

## 2. Target Users

**Primary personas:**

- **Busy professionals** who want to consume reports, articles, and research papers during commutes or workouts.
- **Students** who need to review lengthy academic papers, textbooks, and lecture notes hands-free.
- **People with visual impairments or reading disabilities** (dyslexia, ADHD) who benefit from audio-first consumption.
- **Content creators and writers** who want to hear their own drafts read back to proofread by ear.
- **Researchers** who are drowning in papers and want summaries read aloud at different detail levels.
- **Language learners** who want to hear text pronounced correctly at adjustable speeds.

**Secondary personas:**

- Teams and organizations that want a shared audio-reading workspace for internal documents.
- Podcast producers or educators who want to quickly prototype narrated content from written material.

---

## 3. Core Concepts & Information Architecture

### 3.1 Account

Every user has a personal account. An account holds all their projects, preferences, listening history, and saved voices.

### 3.2 Project

A project is a top-level container — think of it like a folder or a workspace. A user might have projects like "Work Research," "Book Club," "University — Semester 4," or "Personal Blog Drafts." Projects keep things organized.

### 3.3 Conversation

Inside each project, a user creates conversations. A conversation is a single piece of content that has been imported and is ready to be listened to. It could be a single article, a pasted essay, or a 300-page PDF. The word "conversation" is used because the user can interact with the content — summarize it, ask questions about it, annotate it, not just passively listen.

Each conversation stores its own playback position, reading progress, voice settings, summaries, and notes.

### 3.4 Hierarchy

```
Account
 └── Project (many)
      └── Conversation (many)
           ├── Original Content
           ├── Summaries (multiple levels)
           ├── Playback State
           ├── Notes & Highlights
           └── AI Interactions
```

---

## 4. Feature Requirements

### 4.1 Content Ingestion

**What the user can do:**

- **Paste raw text** — Copy-paste any text into a text box. It becomes a conversation instantly.
- **Upload a document** — Upload PDF, DOCX, EPUB, TXT, RTF, or Markdown files. The system extracts all readable text, preserving structure (headings, paragraphs, lists, chapters).
- **Paste a URL** — Paste any web link (article, blog post, documentation page, Wikipedia entry, Google Docs public link, Medium article, Substack post, etc.). The system fetches the page, strips away ads/navigation/clutter, and extracts the clean readable content.
- **Bulk import** — Upload multiple files at once or paste multiple URLs. Each becomes its own conversation within the chosen project.
- **Import from cloud storage** — Connect Google Drive, Dropbox, or OneDrive and pick files directly.

**Behavior expectations:**

- After ingestion, the user sees the extracted content displayed cleanly in a reader view — properly formatted with headings, paragraphs, and structure intact.
- If extraction fails or produces garbage, the user is shown a clear message and can retry, paste the text manually, or report the issue.
- The original source (URL or filename) is always saved and visible for reference.

---

### 4.2 The Reader View

Once content is ingested, the user enters the reader view. This is the heart of the product.

**Layout:**

- The full extracted text is displayed in a clean, distraction-free reading pane — think Kindle or Safari Reader Mode.
- A persistent audio control bar sits at the bottom (or top, user's choice) — like a music player.
- A sidebar (collapsible) shows the document outline / table of contents if structure exists — chapters, headings, sections.

**Text display features:**

- Adjustable font size, font family, line spacing, and theme (light, dark, sepia, custom).
- The currently-being-read sentence or paragraph is visually highlighted in real time as audio plays — like karaoke-style tracking.
- Users can click or tap on any word, sentence, or paragraph in the text to jump playback to that exact position.

---

### 4.3 Text-to-Speech Playback

This is the flagship feature.

**Basic controls:**

- Play / Pause
- Skip forward / backward by sentence, paragraph, or a custom time increment (15s, 30s, 1min)
- Scrubber / progress bar showing position within the full content
- Estimated time remaining

**Speed controls:**

- Adjustable from 0.5x to 4.0x in 0.1x increments.
- A "comfort speed" preset the user can save as their default.
- Per-conversation speed memory — if you listen to dense academic text at 1.2x and casual articles at 2.0x, each conversation remembers its own speed.

**Voice selection:**

The platform offers multiple voice engines and lets the user choose which one to use:

- **Cloud-based AI voices** — High-quality, natural-sounding voices powered by different LLM-based or neural TTS providers. Multiple providers are available, each with different voice characteristics. Users can preview and pick.
- **Local / on-device voices** — Users can download open-source TTS models directly within the app. Models are sourced from Hugging Face and similar repositories. Examples include Pied Piper TTS, Coqui, Piper, Bark, and similar open models. Once downloaded, these voices work fully offline with zero latency and no usage costs.
- **Voice browser** — A dedicated section where users can browse available voices, listen to 10-second previews, see descriptions (e.g., "warm female, American English," "deep male, British English"), filter by language/accent/gender/style, and download or activate them.
- **Favorite voices** — Users can star/favorite voices for quick access.
- **Per-conversation voice** — Each conversation can use a different voice if the user wants.

**Language & accent support:**

- Auto-detect the language of the content and suggest appropriate voices.
- Support for multilingual content — if a document switches languages mid-text, ideally the voice should handle it or the user can set fallback behavior.

---

### 4.4 Persistent Playback Position & Progress Tracking

**The golden rule: Never lose your place.**

- The system automatically saves the user's exact playback position (down to the sentence level) at regular intervals — every 2 to 5 minutes during active listening, and immediately on pause/stop/close.
- A background heartbeat sends progress updates to the backend: "User has listened up to position X in conversation Y."
- When the user returns — whether they refresh the page, switch devices, reopen the app days later — playback resumes exactly where they left off.
- A visual progress indicator on each conversation card shows how much has been listened to (e.g., "42% complete" or a progress bar).
- In the project view, each conversation shows its reading status: Unread, In Progress (with percentage), or Completed.

**Cross-device sync:**

- Since position is saved server-side, a user can start listening on their laptop and continue on their phone seamlessly.

---

### 4.5 AI-Powered Summarization

For long documents, users don't always want to listen to everything. Summarization is a first-class feature.

**Summary levels:**

- **Brief** — A 2-3 sentence executive summary. The absolute essence.
- **Medium** — A few paragraphs covering all major points and key arguments.
- **Detailed** — A thorough summary that preserves most of the structure, key data points, quotes, and nuance — but is still significantly shorter than the original.
- **Custom** — The user types a custom instruction: "Summarize this focusing only on the financial projections," or "Give me just the methodology section in simple terms," or "Explain this like I'm 15 years old." The AI generates a summary tailored to that instruction.

**Summary behavior:**

- Each summary is generated and saved within the conversation. Users can generate multiple summaries at different levels and switch between them.
- Any summary can be played via TTS just like the original content — with the same playback controls, voice selection, and position tracking.
- Summaries are clearly labeled and visually distinct from the original content. Users can toggle between "Original" and any summary view.
- Summaries can be regenerated or edited manually by the user.

---

### 4.6 AI Content Interaction (Beyond Summarization)

The "conversation" metaphor is literal. Users can interact with their content using AI.

**Ask questions about the content:**

- A chat-style interface where the user can ask: "What is the main argument of this paper?" or "What does the author mean by 'elastic demand' on page 12?" The AI answers based on the content.
- Answers can be read aloud with one click.

**Key points extraction:**

- Auto-extract the top N key takeaways from the content and present them as a bulleted list the user can listen to.

**Glossary / term explanation:**

- The user can tap/click any word or phrase and ask "What does this mean?" or "Define this in context." The AI explains it in plain language.
- For technical or academic content, a full auto-generated glossary of key terms can be produced.

**Translation:**

- Translate the entire content (or a summary) into another language and listen to it in that language with an appropriate voice.

**Simplification:**

- "Rewrite this at a 5th-grade reading level" or "Make this less technical." The simplified version is saved and listenable.

**Comparison:**

- If a user has multiple conversations in a project (e.g., 5 research papers), they can ask the AI to compare them: "What do these papers agree on? Where do they disagree?"

---

### 4.7 User Account & Settings

**Account features:**

- Email + password registration, OAuth with Google/Apple/GitHub.
- Profile: display name, avatar, email, preferred language.
- Global default settings: preferred voice, default speed, theme, font preferences.
- Usage dashboard: total listening time, documents completed, streak tracking.

**Account data:**

- All projects, conversations, progress, summaries, notes, and preferences are stored in the database and tied to the user's account.
- Data export: users can export their data (content, notes, summaries) at any time.
- Account deletion: full data deletion on request.

---

### 4.8 Project & Conversation Management

**Projects:**

- Create, rename, archive, delete projects.
- Drag and drop conversations between projects.
- Project-level stats: total conversations, total listening time, completion rate.
- Color-code or tag projects for visual organization.

**Conversations:**

- Each conversation shows: title (auto-generated or user-set), source (URL/filename/"pasted text"), date added, reading progress, last listened date.
- Sort conversations by: date added, last played, progress, title.
- Filter by: status (unread / in progress / completed), content type (article / document / pasted).
- Search across all conversation content — full-text search.
- Archive or delete conversations.
- Duplicate a conversation (useful if a user wants to create a fresh summary without losing existing ones).

---

### 4.9 Highlights, Bookmarks & Notes

**While listening or reading:**

- Tap a sentence or select text to highlight it (multiple highlight colors).
- Add a text note attached to any highlighted passage.
- Add a bookmark at any point — a named marker the user can jump back to instantly (like chapters, but user-defined).
- Voice-note a thought: press a button to record a quick audio note attached to the current position.

**Notes view:**

- A dedicated view showing all highlights, bookmarks, and notes for a conversation, in order.
- This view is itself listenable — the user can play through just their highlighted/noted passages.
- Export highlights and notes as Markdown, PDF, or plain text.

---

### 4.10 Sharing & Collaboration

- Share a conversation via a link — the recipient gets a read-only audio-reader view (no account needed for viewing, account needed for saving).
- Share a project with another user for collaborative listening — both can add conversations, notes, and highlights.
- Team/organization workspaces (future feature) — shared projects, admin controls, shared voice preferences.

---

### 4.11 Offline Mode

- Users who have downloaded local TTS models can listen offline to any content they've previously loaded.
- Content and playback state sync back to the server when connectivity is restored.

---

### 4.12 Notification & Reminders

- "Continue listening" reminders — if a user has been away for X days with in-progress content, a gentle nudge via email or push notification.
- Daily listening goal — users can set a goal (e.g., 30 min/day) and track their streak.

---

## 5. Additional AI-Powered Features (Enhancements)

### 5.1 Smart Chapter Detection

For long documents without headings, the AI auto-detects logical "chapters" or topic shifts and creates a navigable table of contents.

### 5.2 Sentiment & Tone Indicators

Visual indicators alongside the text showing the emotional tone of each section — useful for reviewing speeches, opinion pieces, or creative writing.

### 5.3 Reading Queue

A "Listen Next" queue where users can line up conversations from different projects into a continuous playlist. When one finishes, the next begins automatically.

### 5.4 Podcast-Style Export

Take any conversation (or summary) and export it as an MP3/WAV file — so the user can listen in their regular podcast app, share it, or archive it.

### 5.5 Multi-Voice Narration

For content that has dialogue, interviews, or multiple speakers (e.g., a play, a transcript), assign different voices to different speakers for a richer listening experience.

### 5.6 Focus Mode / Study Mode

A distraction-free mode that locks the screen to just the reader + player, hides notifications, and optionally plays ambient background sound (lo-fi, white noise, rain) behind the narration.

### 5.7 Flashcard Generation

The AI generates flashcards from the content (especially useful for students). These can be reviewed within the app or exported to Anki.

### 5.8 Content Recommendations

Based on what a user has been reading/listening to, suggest publicly available related content (articles, papers, blog posts) they might want to add.

### 5.9 Auto-Tagging & Smart Organization

The AI auto-tags conversations with topics, categories, and entities (people, companies, concepts). Users can then filter across all projects by tag.

### 5.10 Listening Analytics

A personal dashboard showing: total hours listened, average speed, documents completed per week/month, most active listening times, genre/topic breakdown.

### 5.11 Accessibility Features

Beyond being an accessibility tool by nature, additional features include: high-contrast modes, screen reader compatibility, keyboard-only navigation, adjustable highlight colors for color blindness, and sign language avatar for deaf users viewing summaries (future).

### 5.12 Daily Digest

The user can configure a daily "morning briefing" — the system selects the most important unread content or latest additions across projects and generates a 5-minute spoken digest summarizing everything.

### 5.13 Contextual Follow-Up Reading

After finishing a conversation, the AI suggests: "This article references [X concept]. Would you like me to find and add an explainer?" — one click imports the follow-up content.

---

## 6. User Flows

### 6.1 New User First Experience

1. User signs up and lands on an empty dashboard.
2. A friendly onboarding prompt says: "Paste a link, upload a document, or type some text to get started."
3. User pastes a URL.
4. Content is extracted and displayed in the reader within seconds.
5. A tooltip says: "Hit play to start listening, or click any sentence to start from there."
6. User hits play. The voice reads. The text highlights in sync.
7. User adjusts speed. Tries a different voice. Smiles.
8. User closes the tab. Returns the next day. Opens the same conversation. Playback resumes from exactly where they stopped.

### 6.2 Power User Daily Flow

1. User opens the app. Dashboard shows 3 in-progress conversations with progress bars.
2. User adds a new PDF to their "Research" project.
3. They generate a "Brief" summary and a "Custom" summary ("Only the results and conclusions").
4. They listen to the brief summary at 2.5x speed during their commute.
5. Later, they open the full document, jump to a section via the table of contents, and listen at 1.5x while highlighting key sentences.
6. They add a few notes, export their highlights as Markdown, and archive the conversation as "Completed."

### 6.3 Student Study Session

1. Student uploads 4 lecture PDFs into a "Midterm Prep" project.
2. They generate "Detailed" summaries for each.
3. They queue all 4 summaries into the Reading Queue.
4. They turn on Focus Mode with lo-fi background audio and listen at 1.8x.
5. They pause occasionally to highlight important points and add notes.
6. After finishing, they generate flashcards from each document.
7. They review flashcards within the app ahead of the exam.

---

## 7. Success Metrics

- **Activation**: % of new users who play audio within their first session.
- **Retention**: % of users returning within 7 days and 30 days.
- **Engagement depth**: average listening minutes per session, average conversations per user.
- **Completion rate**: % of conversations listened to completion.
- **Resume rate**: % of sessions that begin as a "resume" (indicating the position-save feature is working and valued).
- **Summary usage**: % of conversations where at least one summary is generated.
- **Feature adoption**: usage rates of highlights, notes, AI Q&A, flashcards, queue, offline mode.
- **NPS**: Net Promoter Score from in-app surveys.

---

## 8. Monetization (Conceptual)

- **Free tier**: limited conversations per month, limited cloud voice minutes, access to local/downloaded voices is unlimited.
- **Pro tier**: unlimited conversations, unlimited cloud voice usage, priority AI features (faster summarization, more custom instructions), advanced analytics, podcast export.
- **Team tier**: shared workspaces, admin controls, centralized billing, SSO.

---

## 9. Open Questions & Future Exploration

- Should we support real-time collaborative listening (two users listening in sync, like a "watch party" for reading)?
- Should we build a browser extension that adds a "Send to VoiceReader" button on any webpage?
- Should we integrate with RSS feeds so users can auto-import new articles from their favorite sources?
- Should we explore voice cloning — let users upload a sample of a voice they like and generate a custom voice?
- Should we support video transcript extraction (paste a YouTube link → extract transcript → listen with a better voice)?
- How do we handle copyrighted content responsibly if users share conversations publicly?
- Should there be a mobile-first or native mobile app from day one, or web-first with responsive design?
