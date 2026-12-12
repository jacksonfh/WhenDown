'use client';

import { dayKey } from '@/lib/candidates';

type Props = {
  /** The month to display (any date within that month). */
  month: Date;
  /** The start date of the highlighted block. */
  highlightStart: Date;
  /** How many days the highlighted block covers. */
  highlightLength: number;
  /** Optional accent color for the highlight (defaults to accent). */
  accentColor?: string;
};

/**
 * Compact month view (~140px wide) for use inside swipe cards. Shows the full
 * month grid with the candidate block highlighted so people spatially orient
 * "this is the last weekend before Thanksgiving" at a glance.
 */
export default function MiniMonth({
  month,
  highlightStart,
  highlightLength,
  accentColor,
}: Props) {
  const monthStart = new Date(month.getFullYear(), month.getMonth(), 1);
  const monthEnd = new Date(month.getFullYear(), month.getMonth() + 1, 0);
  const firstDow = monthStart.getDay();
  const daysInMonth = monthEnd.getDate();

  // Build set of highlighted day keys
  const highlightKeys = new Set<string>();
  for (let i = 0; i < highlightLength; i++) {
    const d = new Date(highlightStart);
    d.setDate(d.getDate() + i);
    highlightKeys.add(dayKey(d));
  }

  return (
    <div className="w-full max-w-[180px] mx-auto">
      <div className="text-[10px] text-fg-subtle text-center mb-1 font-medium uppercase tracking-wide">
        {month.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
      </div>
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
          const highlighted = highlightKeys.has(key);
          return (
            <div
              key={key}
              className="aspect-square flex items-center justify-center text-[10px] rounded-[3px]"
              style={{
                background: highlighted ? (accentColor ?? 'hsl(var(--accent))') : 'transparent',
                color: highlighted ? 'white' : 'hsl(var(--fg-muted))',
                fontWeight: highlighted ? 500 : 400,
              }}
            >
              {day}
            </div>
          );
        })}
      </div>
    </div>
  );
}
