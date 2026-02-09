import { annotationRepository } from '../repositories/annotation.repository';
import { complete } from '@/features/ai/services/ai-client';
import type { Annotation } from '@/lib/db/schema';

interface CreateAnnotationInput {
  startOffset: number;
  endOffset: number;
  selectedText: string;
  note?: string;
  color?: string;
}

export const annotationService = {
  async createAnnotation(
    conversationId: string,
    userId: string,
    input: CreateAnnotationInput
  ): Promise<Annotation> {
    return annotationRepository.create({
      conversationId,
      userId,
      startOffset: input.startOffset,
      endOffset: input.endOffset,
      selectedText: input.selectedText,
      note: input.note ?? null,
      color: input.color ?? '#fbbf24'
    });
  },

  async explainAnnotation(
    annotationId: string,
    userId: string
  ): Promise<Annotation> {
    const annotation = await annotationRepository.findById(annotationId);
    if (!annotation) {
      throw new Error('Annotation not found');
    }
    if (annotation.userId !== userId) {
      throw new Error('Not authorized to access this annotation');
    }

    const explanation = await complete(
      `Explain the following text selection in the context of the document: '${annotation.selectedText}'`,
      {
        maxTokens: 1000,
        temperature: 0.3,
        systemPrompt:
          'You are a helpful reading assistant. Provide a clear, concise explanation of the selected text. Focus on meaning, context, and significance.'
      }
    );

    const updated = await annotationRepository.update(annotationId, {
      aiExplanation: explanation
    });

    if (!updated) {
      throw new Error('Failed to update annotation');
    }

    return updated;
  },

  async listAnnotations(
    conversationId: string,
    userId: string
  ): Promise<Annotation[]> {
    return annotationRepository.findByConversation(conversationId, userId);
  },

  async updateAnnotation(
    id: string,
    userId: string,
    data: Partial<CreateAnnotationInput>
  ): Promise<Annotation> {
    const annotation = await annotationRepository.findById(id);
    if (!annotation) {
      throw new Error('Annotation not found');
    }
    if (annotation.userId !== userId) {
      throw new Error('Not authorized to access this annotation');
    }

    const updated = await annotationRepository.update(id, data);
    if (!updated) {
      throw new Error('Failed to update annotation');
    }

    return updated;
  },

  async deleteAnnotation(id: string, userId: string): Promise<boolean> {
    const annotation = await annotationRepository.findById(id);
    if (!annotation) {
      throw new Error('Annotation not found');
    }
    if (annotation.userId !== userId) {
      throw new Error('Not authorized to access this annotation');
    }

    return annotationRepository.delete(id);
  }
};
