import { NewContentBlock } from '@/lib/db/schema'

interface ExtractedBlock {
  blockType: 'heading' | 'paragraph' | 'list' | 'quote' | 'code'
  headingLevel?: number
  content: string
  plainText: string
}

function countWords(text: string): number {
  return text
    .trim()
    .split(/\s+/)
    .filter((w) => w.length > 0).length
}

function estimateReadTime(wordCount: number): number {
  return Math.ceil(wordCount / 200)
}

function extractBlocksFromText(text: string): ExtractedBlock[] {
  const lines = text.split('\n')
  const blocks: ExtractedBlock[] = []
  let currentParagraph = ''

  const flushParagraph = (): void => {
    const trimmed = currentParagraph.trim()
    if (trimmed) {
      blocks.push({
        blockType: 'paragraph',
        content: trimmed,
        plainText: trimmed
      })
    }
    currentParagraph = ''
  }

  for (const line of lines) {
    const trimmedLine = line.trim()

    if (!trimmedLine) {
      flushParagraph()
      continue
    }

    // Detect markdown headings
    const headingMatch = trimmedLine.match(/^(#{1,6})\s+(.+)$/)
    if (headingMatch) {
      flushParagraph()
      const level = headingMatch[1].length
      const text = headingMatch[2]
      blocks.push({
        blockType: 'heading',
        headingLevel: level,
        content: text,
        plainText: text
      })
      continue
    }

    // Detect blockquotes
    if (trimmedLine.startsWith('>')) {
      flushParagraph()
      const quoteText = trimmedLine.replace(/^>\s*/, '')
      blocks.push({
        blockType: 'quote',
        content: quoteText,
        plainText: quoteText
      })
      continue
    }

    // Detect list items
    if (/^[-*+]\s/.test(trimmedLine) || /^\d+\.\s/.test(trimmedLine)) {
      flushParagraph()
      const listText = trimmedLine.replace(/^[-*+]\s|^\d+\.\s/, '')
      blocks.push({
        blockType: 'list',
        content: trimmedLine,
        plainText: listText
      })
      continue
    }

    // Detect code blocks (triple backtick)
    if (trimmedLine.startsWith('```')) {
      flushParagraph()
      continue
    }

    // Detect uppercase headings (heuristic: all-caps lines under 100 chars)
    if (
      trimmedLine.length < 100 &&
      trimmedLine === trimmedLine.toUpperCase() &&
      /[A-Z]/.test(trimmedLine) &&
      !/[.!?,;:]$/.test(trimmedLine)
    ) {
      flushParagraph()
      blocks.push({
        blockType: 'heading',
        headingLevel: 2,
        content: trimmedLine,
        plainText: trimmedLine
      })
      continue
    }

    // Accumulate paragraph text
    currentParagraph += (currentParagraph ? ' ' : '') + trimmedLine
  }

  flushParagraph()
  return blocks
}

async function extractFromUrl(url: string): Promise<ExtractedBlock[]> {
  const { Readability } = await import('@mozilla/readability')
  const { JSDOM } = await import('jsdom')

  const response = await fetch(url)
  if (!response.ok) throw new Error(`Failed to fetch URL: ${response.status}`)

  const html = await response.text()
  const dom = new JSDOM(html, { url })
  const reader = new Readability(dom.window.document)
  const article = reader.parse()

  if (!article) throw new Error('Could not extract content from URL')

  const textContent = article.textContent || ''
  return extractBlocksFromText(textContent)
}

async function extractFromDocument(
  buffer: Buffer,
  mimeType: string
): Promise<ExtractedBlock[]> {
  if (mimeType === 'text/plain' || mimeType === 'text/markdown') {
    const text = buffer.toString('utf-8')
    return extractBlocksFromText(text)
  }

  if (mimeType === 'application/pdf') {
    const { PDFParse } = await import('pdf-parse')
    const parser = new PDFParse({ data: new Uint8Array(buffer) })
    const result = await parser.getText()
    await parser.destroy()
    return extractBlocksFromText(result.text)
  }

  if (
    mimeType ===
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ) {
    const mammoth = await import('mammoth')
    const result = await mammoth.extractRawText({ buffer })
    return extractBlocksFromText(result.value)
  }

  throw new Error(`Unsupported file type: ${mimeType}`)
}

export const ingestionService = {
  extractBlocksFromText,
  extractFromUrl,
  extractFromDocument,

  buildContentBlocks(
    conversationId: string,
    extracted: ExtractedBlock[]
  ): { blocks: NewContentBlock[]; totalWords: number } {
    let charOffset = 0
    let totalWords = 0
    const blocks: NewContentBlock[] = extracted.map((block, index) => {
      const words = countWords(block.plainText)
      totalWords += words
      const result: NewContentBlock = {
        conversationId,
        blockType: block.blockType,
        headingLevel: block.headingLevel ?? null,
        content: block.content,
        plainText: block.plainText,
        wordCount: words,
        charOffset,
        sortOrder: index
      }
      charOffset += block.plainText.length + 1
      return result
    })

    return { blocks, totalWords }
  },

  estimateReadTime
}
