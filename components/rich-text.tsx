import React from 'react';

// Minimal, XSS-safe rich text: **bold**, *italic*, [text](url) links, and line breaks.
// Text is treated as plain (React escapes it); only these markers become elements.
function renderInline(text: string, keyPrefix: string): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  const regex = /\*\*([^*]+)\*\*|\*([^*]+)\*|\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let i = 0;
  while ((m = regex.exec(text))) {
    if (m.index > last) nodes.push(text.slice(last, m.index));
    if (m[1]) nodes.push(<strong key={`${keyPrefix}-b${i}`}>{m[1]}</strong>);
    else if (m[2]) nodes.push(<em key={`${keyPrefix}-i${i}`}>{m[2]}</em>);
    else if (m[3] && m[4])
      nodes.push(
        <a key={`${keyPrefix}-a${i}`} href={m[4]} target="_blank" rel="noopener noreferrer" className="link">
          {m[3]}
        </a>,
      );
    last = regex.lastIndex;
    i++;
  }
  if (last < text.length) nodes.push(text.slice(last));
  return nodes;
}

export function RichText({ text, className = '' }: { text: string; className?: string }) {
  const lines = text.split('\n');
  return (
    <div className={className}>
      {lines.map((line, idx) => (
        <p key={idx} className="min-h-[1em]">
          {renderInline(line, `l${idx}`)}
        </p>
      ))}
    </div>
  );
}
