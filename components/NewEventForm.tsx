'use client';

import { useState, useTransition } from 'react';
import { createEvent } from '@/app/actions';
import { DAY_LABELS } from '@/types';
import CalendarPreview from './CalendarPreview';

type SpecialBlock = { startDate: string; length: number; label: string };

export default function NewEventForm() {
  const [title, setTitle] = useState('');
  const today = new Date().toISOString().slice(0, 10);
  const [startDate, setStartDate] = useState(today);
  const [endDate, setEndDate] = useState(() => {
    const d = new Date();
    d.setMonth(d.getMonth() + 2);
    return d.toISOString().slice(0, 10);
  });
  const [allowedStartDays, setAllowedStartDays] = useState<number[]>([5, 6]);
  const [eventLength, setEventLength] = useState(2);
  const [groupSize, setGroupSize] = useState(5);
  const [specialBlocks, setSpecialBlocks] = useState<SpecialBlock[]>([]);
  const [showSpecial, setShowSpecial] = useState(false);
  const [error, setError] = useState('');
  const [pending, startTransition] = useTransition();

  function toggleDay(d: number) {
    setAllowedStartDays(prev => prev.includes(d) ? prev.filter(x => x !== d) : [...prev, d]);
  }

  function addSpecial() {
    const next = new Date();
    next.setMonth(next.getMonth() + 1);
    setSpecialBlocks([...specialBlocks, { startDate: next.toISOString().slice(0, 10), length: 3, label: '' }]);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError('');

    const fd = new FormData();
    fd.set('title', title);
    fd.set('startDate', startDate);
    fd.set('endDate', endDate);
    allowedStartDays.forEach(d => fd.append('allowedStartDays', String(d)));
    fd.set('eventLength', String(eventLength));
    fd.set('groupSize', String(groupSize));
    fd.set('specialBlocks', JSON.stringify(specialBlocks));

    startTransition(async () => {
      const res = await createEvent(fd);
      if (res?.error) setError(res.error);
    });
  }

  return (
    <form onSubmit={submit} className="space-y-5">
      <div>
        <label className="block text-sm text-fg-muted mb-1.5">Event title</label>
        <input value={title} onChange={e => setTitle(e.target.value)} className="w-full" placeholder="Bachelor weekend at the beach" required />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-sm text-fg-muted mb-1.5">From</label>
          <input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} className="w-full" required />
        </div>
        <div>
          <label className="block text-sm text-fg-muted mb-1.5">To</label>
          <input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} className="w-full" required />
        </div>
      </div>

      <div>
        <label className="block text-sm text-fg-muted mb-1">Allowed start days</label>
        <div className="text-xs text-fg-subtle mb-2">
          Which day can the event start on?
        </div>
        <div className="flex gap-1.5">
          {DAY_LABELS.map((label, idx) => {
            const active = allowedStartDays.includes(idx);
            return (
              <button
                key={idx}
                type="button"
                onClick={() => toggleDay(idx)}
                className={`flex-1 py-2 text-xs font-medium rounded-md border transition ${
                  active
                    ? 'bg-fg text-bg border-fg'
                    : 'bg-bg text-fg-muted border-border hover:border-fg-subtle hover:text-fg'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-sm text-fg-muted mb-1.5">Length (days)</label>
          <input type="number" min={1} max={30} value={eventLength}
            onChange={e => setEventLength(Math.max(1, Number(e.target.value) || 1))} className="w-full" />
        </div>
        <div>
          <label className="block text-sm text-fg-muted mb-1.5">Group size</label>
          <input type="number" min={2} max={50} value={groupSize}
            onChange={e => setGroupSize(Math.max(2, Number(e.target.value) || 2))} className="w-full" />
        </div>
      </div>

      <div className="border border-border rounded-md">
        <button
          type="button"
          onClick={() => setShowSpecial(!showSpecial)}
          className="w-full flex items-center justify-between p-3 text-left"
        >
          <span className="flex items-center gap-2">
            <span className={`text-fg-subtle transition-transform ${showSpecial ? 'rotate-90' : ''}`}>›</span>
            <span className="text-sm font-medium">Special dates</span>
            <span className="text-xs text-fg-subtle">Holidays, vacation weeks ({specialBlocks.length})</span>
          </span>
        </button>
        {showSpecial && (
          <div className="p-3 pt-0 space-y-2">
            <p className="text-xs text-fg-subtle">
              These bypass the rules above — useful for holiday weekends with extra days.
            </p>
            {specialBlocks.map((sb, idx) => (
              <div key={idx} className="flex gap-2 items-center bg-bg-subtle rounded-md p-2">
                <input type="date" value={sb.startDate}
                  onChange={e => { const next = [...specialBlocks]; next[idx].startDate = e.target.value; setSpecialBlocks(next); }} />
                <input type="number" min={1} max={14} value={sb.length} className="w-16"
                  onChange={e => { const next = [...specialBlocks]; next[idx].length = Number(e.target.value) || 1; setSpecialBlocks(next); }} />
                <span className="text-xs text-fg-subtle">days</span>
                <input value={sb.label} placeholder="Label" className="flex-1"
                  onChange={e => { const next = [...specialBlocks]; next[idx].label = e.target.value; setSpecialBlocks(next); }} />
                <button type="button"
                  onClick={() => setSpecialBlocks(specialBlocks.filter((_, i) => i !== idx))}
                  className="px-2 py-1 text-sm text-fg-muted hover:text-danger-fg">✕</button>
              </div>
            ))}
            <button type="button" onClick={addSpecial}
              className="text-sm text-accent-fg hover:underline">+ Add special date</button>
          </div>
        )}
      </div>

      <div>
        <div className="text-xs uppercase tracking-wider text-fg-muted mb-2">Preview</div>
        <CalendarPreview
          startDate={startDate}
          endDate={endDate}
          allowedStartDays={allowedStartDays}
          eventLength={eventLength}
          specialBlocks={specialBlocks}
        />
      </div>

      {error && <div className="text-sm text-danger-fg">{error}</div>}

      <div className="flex gap-2">
        <button type="submit" disabled={pending}
          className="px-4 py-2 rounded-md bg-fg text-bg text-sm font-medium disabled:opacity-50">
          {pending ? 'Creating…' : 'Create event'}
        </button>
      </div>
    </form>
  );
}
