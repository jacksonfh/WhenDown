import type { Candidate, EventRow, SpecialBlockRow } from '@/types';

export function parseDate(s: string): Date {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function dayKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/**
 * Generate candidates. For each (date in range × allowed_start_day), we create
 * one candidate for each length from event_length (min) to event_length_max (max),
 * provided the block fits in the date range.
 *
 * Candidate id includes the length so Fri-Sat and Fri-Sun are distinct records.
 */
export function generateCandidates(
  event: Pick<EventRow, 'start_date' | 'end_date' | 'allowed_start_days' | 'event_length' | 'event_length_max'>,
  specials: SpecialBlockRow[],
): Candidate[] {
  const start = parseDate(event.start_date);
  const end = parseDate(event.end_date);
  const minLen = event.event_length;
  const maxLen = event.event_length_max ?? event.event_length;
  const out: Candidate[] = [];

  const cursor = new Date(start);
  while (cursor <= end) {
    if (event.allowed_start_days.includes(cursor.getDay())) {
      for (let len = minLen; len <= maxLen; len++) {
        const blockEnd = new Date(cursor);
        blockEnd.setDate(blockEnd.getDate() + len - 1);
        if (blockEnd > end) continue;
        // Id suffix with length for uniqueness when min != max.
        const id = minLen === maxLen ? dayKey(cursor) : `${dayKey(cursor)}-${len}`;
        out.push({
          id,
          start: new Date(cursor),
          length: len,
          isSpecial: false,
        });
      }
    }
    cursor.setDate(cursor.getDate() + 1);
  }

  for (const sb of specials) {
    out.push({
      id: `special-${sb.id}`,
      start: parseDate(sb.start_date),
      length: sb.length,
      isSpecial: true,
      label: sb.label ?? undefined,
    });
  }

  out.sort((a, b) => {
    const t = a.start.getTime() - b.start.getTime();
    if (t !== 0) return t;
    return a.length - b.length;
  });
  return out;
}

export function fmtRange(start: Date, length: number): string {
  if (length === 1) {
    return start.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
  }
  const end = new Date(start);
  end.setDate(end.getDate() + length - 1);
  const sameMonth = start.getMonth() === end.getMonth();
  const startStr = start.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
  const endStr = sameMonth
    ? end.toLocaleDateString('en-US', { weekday: 'short', day: 'numeric' })
    : end.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
  return `${startStr} – ${endStr}`;
}
