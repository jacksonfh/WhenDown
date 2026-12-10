'use client';

import { useState } from 'react';
import { generateCandidates, parseDate, dayKey } from '@/lib/candidates';
import type { Candidate } from '@/types';

type Props = {
  startDate: string;
  endDate: string;
  allowedStartDays: number[];
  eventLength: number;
  eventLengthMax?: number;
  specialBlocks: { startDate: string; length: number; label?: string }[];
  decisions?: Record<string, 'yes' | 'no'>;
  onCellClick?: (candidateId: string) => void;
  mode?: 'preview' | 'respond';
};

export default function CalendarPreview({
  startDate,
  endDate,
  allowedStartDays,
  eventLength,
  eventLengthMax,
  specialBlocks,
  decisions = {},
  onCellClick,
  mode = 'preview',
}: Props) {
  const [currentMonth, setCurrentMonth] = useState(() => parseDate(startDate));

  const maxLen = eventLengthMax ?? eventLength;

  const candidates: Candidate[] = generateCandidates(
    {
      start_date: startDate,
      end_date: endDate,
      allowed_start_days: allowedStartDays,
      event_length: eventLength,
      event_length_max: maxLen,
    },
    specialBlocks.map((sb, i) => ({
      id: `preview-special-${i}`,
      event_id: '',
      start_date: sb.startDate,
      length: sb.length,
      label: sb.label ?? null,
    })),
  );

  // Build blockDates: only consider the MIN-length candidate for each start date for visualization.
  // When lengths vary, the swipe view is the better place for per-length picking.
  const seenStarts = new Set<string>();
  const minLenCandidates: Candidate[] = [];
  for (const c of candidates) {
    const startKey = dayKey(c.start);
    if (seenStarts.has(startKey)) continue;
    seenStarts.add(startKey);
    minLenCandidates.push(c);
  }

  const blockDates: Record<string, { isStart: boolean; candidateId: string; isSpecial: boolean }> = {};
  for (const c of minLenCandidates) {
    for (let i = 0; i < c.length; i++) {
      const d = new Date(c.start);
      d.setDate(d.getDate() + i);
      blockDates[dayKey(d)] = { isStart: i === 0, candidateId: c.id, isSpecial: c.isSpecial };
    }
  }

  const monthStart = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), 1);
  const monthEnd = new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 0);
  const firstDow = monthStart.getDay();
  const daysInMonth = monthEnd.getDate();

  return (
    <div className="bg-bg-subtle rounded-lg p-4">
      <div className="flex justify-between items-center mb-3">
        <div className="text-sm font-medium">
          {currentMonth.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
        </div>
        <div className="flex gap-1">
          <button type="button" onClick={() => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1, 1))}
            className="w-7 h-7 rounded-md border border-border hover:bg-bg text-sm">‹</button>
          <button type="button" onClick={() => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 1))}
            className="w-7 h-7 rounded-md border border-border hover:bg-bg text-sm">›</button>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-1">
        {['S','M','T','W','T','F','S'].map((d, i) => (
          <div key={i} className="text-center text-[11px] text-fg-subtle font-medium py-1">{d}</div>
        ))}
        {Array.from({ length: firstDow }).map((_, i) => <div key={`e${i}`} />)}
        {Array.from({ length: daysInMonth }).map((_, i) => {
          const day = i + 1;
          const date = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), day);
          const key = dayKey(date);
          const block = blockDates[key];
          const decision = block ? decisions[block.candidateId] : undefined;

          let cls = 'aspect-square flex items-center justify-center text-xs rounded-md border border-transparent select-none';
          let clickable = false;

          if (!block) {
            cls += ' text-fg-subtle opacity-30';
          } else if (decision === 'yes') {
            cls += ' bg-success-bg text-success-fg border-success/30 font-medium';
          } else if (decision === 'no') {
            cls += ' bg-danger-bg text-danger-fg line-through border-danger/30';
          } else if (block.isStart) {
            cls += ' bg-bg border-border font-medium';
            if (mode === 'respond') {
              cls += ' cursor-pointer hover:border-fg-subtle';
              clickable = true;
            }
          } else {
            cls += ' bg-accent-bg/40 text-accent-fg/80';
          }

          return (
            <div
              key={key}
              className={cls}
              onClick={clickable && onCellClick ? () => onCellClick(block.candidateId) : undefined}
              title={block?.isSpecial ? 'Special date' : undefined}
            >
              {day}
            </div>
          );
        })}
      </div>

      <div className="flex gap-3 mt-3 text-[11px] text-fg-muted flex-wrap">
        <Legend swatch="bg-bg border-border" label="Available start" />
        {eventLength > 1 && <Legend swatch="bg-accent-bg/40" label="Block continues" />}
        {mode === 'respond' && <>
          <Legend swatch="bg-success-bg" label="You're free" />
          <Legend swatch="bg-danger-bg" label="Hard no" />
        </>}
      </div>

      <div className="text-xs text-fg-subtle mt-2">
        {candidates.length} {candidates.length === 1 ? 'date' : 'dates'} match
        {maxLen > eventLength && mode === 'respond' && (
          <span> — use swipe view to pick specific lengths</span>
        )}
      </div>
    </div>
  );
}

function Legend({ swatch, label }: { swatch: string; label: string }) {
  return (
    <div className="flex items-center gap-1.5">
      <div className={`w-3 h-3 rounded-sm border ${swatch}`} />
      <span>{label}</span>
    </div>
  );
}
