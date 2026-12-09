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

export function generateCandidates(
  event: Pick<EventRow, 'start_date' | 'end_date' | 'allowed_start_days' | 'event_length'>,
  specials: SpecialBlockRow[],
): Candidate[] {
  const start = parseDate(event.start_date);
  const end = parseDate(event.end_date);
  const out: Candidate[] = [];

  const cursor = new Date(start);
  while (cursor <= end) {
    if (event.allowed_start_days.includes(cursor.getDay())) {
      const blockEnd = new Date(cursor);
      blockEnd.setDate(blockEnd.getDate() + event.event_length - 1);
      if (blockEnd <= end) {
        out.push({
          id: dayKey(cursor),
          start: new Date(cursor),
          length: event.event_length,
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

  out.sort((a, b) => a.start.getTime() - b.start.getTime());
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
