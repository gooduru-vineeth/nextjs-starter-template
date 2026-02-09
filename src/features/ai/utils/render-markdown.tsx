import React from 'react';

function renderInlineFormatting(text: string): React.ReactNode {
  // Simple bold handling: **text**
  const parts = text.split(/(\*\*[^*]+\*\*)/);
  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={i} className='font-semibold'>
          {part.slice(2, -2)}
        </strong>
      );
    }
    return part;
  });
}

export function renderMarkdownText(text: string): React.ReactNode {
  const lines = text.split('\n');

  return lines.map((line, i) => {
    // Headings
    if (line.startsWith('### ')) {
      return (
        <h4 key={i} className='mt-3 mb-1 text-sm font-semibold'>
          {line.slice(4)}
        </h4>
      );
    }
    if (line.startsWith('## ')) {
      return (
        <h3 key={i} className='mt-4 mb-1 font-semibold'>
          {line.slice(3)}
        </h3>
      );
    }
    if (line.startsWith('# ')) {
      return (
        <h2 key={i} className='mt-4 mb-2 text-lg font-bold'>
          {line.slice(2)}
        </h2>
      );
    }

    // Numbered list items
    const numberedMatch = line.match(/^(\d+)\.\s+(.*)$/);
    if (numberedMatch) {
      return (
        <li key={i} className='ml-4 list-decimal text-sm'>
          {renderInlineFormatting(numberedMatch[2])}
        </li>
      );
    }

    // Bullet points
    if (line.startsWith('- ') || line.startsWith('* ')) {
      return (
        <li key={i} className='ml-4 list-disc text-sm'>
          {renderInlineFormatting(line.slice(2))}
        </li>
      );
    }

    // Empty lines
    if (line.trim() === '') {
      return <div key={i} className='h-2' />;
    }

    // Regular paragraphs
    return (
      <p key={i} className='text-sm leading-relaxed'>
        {renderInlineFormatting(line)}
      </p>
    );
  });
}
