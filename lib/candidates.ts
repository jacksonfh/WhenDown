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
 * One candidate per allowed start date. Candidate.length is the MAX length
 * (how long the trip COULD run). Candidate.lengthMin is set only when
 * min != max, telling the UI to display "Fri Sep 25 · 2–3 day trip".
 *
 * This keeps the swipe deck simple: respondents choose a start date; the
 * group figures out the actual length amongst themselves after a date wins.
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
      // Pick the largest length that still fits in the date range.
      let fittingMax = Math.min(maxLen, 30);
      while (fittingMax >= minLen) {
        const blockEnd = new Date(cursor);
        blockEnd.setDate(blockEnd.getDate() + fittingMax - 1);
        if (blockEnd <= end) break;
        fittingMax--;
      }
      if (fittingMax >= minLen) {
        out.push({
          id: dayKey(cursor),
          start: new Date(cursor),
          length: fittingMax,
          lengthMin: minLen < fittingMax ? minLen : undefined,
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

/** The date-range display, e.g. "Fri Sep 25 – Sun Sep 27" or just "Fri Sep 25". */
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

/**
 * Human text for a candidate.
 *   - Fixed length → primary is the full date range; secondary is "N-day block".
 *   - Variable length → primary is just the start date; secondary is "min–max day trip".
 */
export function describeCandidate(c: Candidate): { primary: string; secondary: string } {
  if (c.lengthMin && c.lengthMin < c.length) {
    const startStr = c.start.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
    return { primary: startStr, secondary: `${c.lengthMin}–${c.length} day trip` };
  }
  return {
    primary: fmtRange(c.start, c.length),
    secondary: c.length === 1 ? 'Single day' : `${c.length}-day block`,
  };
}
