'use client';

import { useEffect, useRef, useCallback } from 'react';

interface AnnotationData {
  id: string;
  startOffset: number;
  endOffset: number;
  selectedText: string;
  color: string | null;
  note: string | null;
  aiExplanation: string | null;
}

interface AnnotationOverlayProps {
  annotations: AnnotationData[];
  contentRef: React.RefObject<HTMLDivElement | null>;
}

function highlightRange(
  container: HTMLElement,
  annotation: AnnotationData
): void {
  const allSections = Array.from(container.querySelectorAll('[data-offset]'));

  for (const section of allSections) {
    const sectionOffset = parseInt(
      section.getAttribute('data-offset') ?? '0',
      10
    );
    const sectionText = section.textContent ?? '';
    const sectionEnd = sectionOffset + sectionText.length;

    // Check if annotation overlaps with this section
    if (
      annotation.startOffset >= sectionEnd ||
      annotation.endOffset <= sectionOffset
    ) {
      continue;
    }

    // Find text nodes and wrap matching ranges
    const walker = document.createTreeWalker(
      section,
      NodeFilter.SHOW_TEXT,
      null
    );

    let currentOffset = sectionOffset;
    const textNodes: { node: Text; start: number; end: number }[] = [];

    while (walker.nextNode()) {
      const textNode = walker.currentNode as Text;
      const nodeLength = (textNode.textContent ?? '').length;
      textNodes.push({
        node: textNode,
        start: currentOffset,
        end: currentOffset + nodeLength
      });
      currentOffset += nodeLength;
    }

    for (const { node, start, end } of textNodes) {
      const overlapStart = Math.max(annotation.startOffset, start);
      const overlapEnd = Math.min(annotation.endOffset, end);

      if (overlapStart >= overlapEnd) continue;

      const text = node.textContent ?? '';
      const relStart = overlapStart - start;
      const relEnd = overlapEnd - start;

      // Don't wrap if already wrapped
      if (
        node.parentElement?.getAttribute('data-annotation-id') === annotation.id
      ) {
        continue;
      }

      const before = text.slice(0, relStart);
      const highlighted = text.slice(relStart, relEnd);
      const after = text.slice(relEnd);

      const parent = node.parentNode;
      if (!parent) continue;

      const fragment = document.createDocumentFragment();

      if (before) {
        fragment.appendChild(document.createTextNode(before));
      }

      const mark = document.createElement('mark');
      mark.setAttribute('data-annotation-id', annotation.id);
      mark.style.backgroundColor = (annotation.color ?? '#fbbf24') + '40';
      mark.style.borderBottom = `2px solid ${annotation.color ?? '#fbbf24'}`;
      mark.style.cursor = 'pointer';
      mark.style.borderRadius = '2px';
      mark.textContent = highlighted;

      if (annotation.note || annotation.aiExplanation) {
        const tooltipText = [annotation.note, annotation.aiExplanation]
          .filter(Boolean)
          .join('\n\n');
        mark.title = tooltipText;
      }

      fragment.appendChild(mark);

      if (after) {
        fragment.appendChild(document.createTextNode(after));
      }

      parent.replaceChild(fragment, node);
    }
  }
}

function clearHighlights(container: HTMLElement): void {
  const marks = container.querySelectorAll('mark[data-annotation-id]');
  marks.forEach((mark) => {
    const parent = mark.parentNode;
    if (!parent) return;
    const textNode = document.createTextNode(mark.textContent ?? '');
    parent.replaceChild(textNode, mark);
    parent.normalize();
  });
}

export function AnnotationOverlay({
  annotations,
  contentRef
}: AnnotationOverlayProps): React.ReactNode {
  const prevAnnotationsRef = useRef<string>('');

  const applyHighlights = useCallback((): void => {
    const container = contentRef.current;
    if (!container) return;

    clearHighlights(container);

    // Apply highlights from last to first to avoid offset issues
    const sorted = [...annotations].sort(
      (a, b) => b.startOffset - a.startOffset
    );
    for (const annotation of sorted) {
      highlightRange(container, annotation);
    }
  }, [annotations, contentRef]);

  useEffect(() => {
    const key = JSON.stringify(annotations.map((a) => a.id));
    if (key === prevAnnotationsRef.current) return;
    prevAnnotationsRef.current = key;

    // Small delay to ensure DOM is ready
    const timer = setTimeout(() => {
      applyHighlights();
    }, 100);

    return () => clearTimeout(timer);
  }, [annotations, applyHighlights]);

  return null;
}
