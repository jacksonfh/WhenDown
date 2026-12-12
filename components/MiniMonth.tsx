'use client';

import { dayKey } from '@/lib/candidates';

export type MiniMonthHighlight = {
  start: Date;
  length: number;
  variant?: 'favorite' | 'picked' | 'default';
};

type Props = {
  /** The month to display (any date within that month). */
  month: Date;
  /** One or more highlighted blocks. */
  highlights: MiniMonthHighlight[];
  /** Hide the month header (useful if the parent already labels it). */
  hideHeader?: boolean;
};

/**
 * Compact month view (~140px wide). Used on swipe cards (single highlight)
 * and on the rank-stage overview (multiple highlights with favorite/picked
 * variants).
 */
export default function MiniMonth({ month, highlights, hideHeader }: Props) {
  const monthStart = new Date(month.getFullYear(), month.getMonth(), 1);
  const monthEnd = new Date(month.getFullYear(), month.getMonth() + 1, 0);
  const firstDow = monthStart.getDay();
  const daysInMonth = monthEnd.getDate();

  // Build map of day key -> strongest variant covering it.
  // Favorite wins over picked wins over default.
  const variantPriority = { favorite: 3, picked: 2, default: 1 } as const;
  const dayVariants: Record<string, 'favorite' | 'picked' | 'default'> = {};
  for (const h of highlights) {
    const variant = h.variant ?? 'default';
    for (let i = 0; i < h.length; i++) {
      const d = new Date(h.start);
      d.setDate(d.getDate() + i);
      const key = dayKey(d);
      const existing = dayVariants[key];
      if (!existing || variantPriority[variant] > variantPriority[existing]) {
        dayVariants[key] = variant;
      }
    }
  }

  const styleFor = (v: 'favorite' | 'picked' | 'default'): React.CSSProperties => {
    if (v === 'favorite') return { background: 'hsl(var(--accent))', color: 'white', fontWeight: 500 };
    if (v === 'picked') return { background: 'hsl(var(--accent-bg))', color: 'hsl(var(--accent-fg))', fontWeight: 500 };
    return { background: 'hsl(var(--accent))', color: 'white', fontWeight: 500 };
  };

  return (
    <div className="w-full max-w-[150px] sm:max-w-[180px] mx-auto">
      {!hideHeader && (
        <div className="text-[10px] text-fg-subtle text-center mb-1 font-medium uppercase tracking-wide">
          {month.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
        </div>
      )}
      <div className="grid grid-cols-7 gap-[2px]">
        {['S','M','T','W','T','F','S'].map((d, i) => (
          <div key={i} className="text-[9px] text-fg-subtle text-center">{d}</div>
        ))}
        {Array.from({ length: firstDow }).map((_, i) => (
          <div key={`e${i}`} />
        ))}
        {Array.from({ length: daysInMonth }).map((_, i) => {
          const day = i + 1;
          const date = new Date(month.getFullYear(), month.getMonth(), day);
          const key = dayKey(date);
          const variant = dayVariants[key];
          const style: React.CSSProperties = variant
            ? styleFor(variant)
            : { color: 'hsl(var(--fg-muted))', fontWeight: 400 };
          return (
            <div
              key={key}
              className="aspect-square flex items-center justify-center text-[10px] rounded-[3px]"
              style={style}
            >
              {day}
            </div>
          );
        })}
      </div>
    </div>
  );
}
