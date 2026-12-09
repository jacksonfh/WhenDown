'use client';

import { useState } from 'react';

export default function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);

  return (
    <button
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setCopied(true);
          setTimeout(() => setCopied(false), 1500);
        } catch {
          // ignore
        }
      }}
      className="px-3 py-1.5 rounded-md border border-border text-sm hover:bg-bg-muted shrink-0"
    >
      {copied ? 'Copied' : 'Copy'}
    </button>
  );
}
