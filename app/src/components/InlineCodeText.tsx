import { Fragment } from 'react';

interface InlineCodeTextProps {
  text: string;
  className?: string;
}

/**
 * Renders plain text with inline `backtick` segments styled as warm monospace code pills.
 */
export function InlineCodeText({ text, className }: InlineCodeTextProps) {
  const parts = text.split(/(`[^`]+`)/g);
  return (
    <span className={className}>
      {parts.map((part, idx) => {
        if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
          return (
            <code
              key={idx}
              className="mx-0.5 px-1.5 py-[1px] rounded-md text-[0.86em] font-medium bg-[var(--bg-subtle)] text-[var(--ink-primary)] border border-[var(--border-subtle)]"
            >
              {part.slice(1, -1)}
            </code>
          );
        }
        return <Fragment key={idx}>{part}</Fragment>;
      })}
    </span>
  );
}
