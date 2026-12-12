'use client';

import { useState, useTransition } from 'react';
import { createEvent } from '@/app/actions';
import { DAY_LABELS } from '@/types';
import { getUSHolidaysInRange } from '@/lib/holidays';
import { parseDate } from '@/lib/candidates';
import CalendarPreview from './CalendarPreview';
import IconPicker from './IconPicker';
import EventIcon from './EventIcon';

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
  const [eventLengthMax, setEventLengthMax] = useState(2);
  const [groupSize, setGroupSize] = useState<string>('');  // empty string = unset
  const [requireAllAttendees, setRequireAllAttendees] = useState(false);
  const [iconName, setIconName] = useState<string | null>(null);
  const [iconColor, setIconColor] = useState<string | null>(null);
  const [specialBlocks, setSpecialBlocks] = useState<SpecialBlock[]>([]);
  const [showSpecial, setShowSpecial] = useState(false);
  const [showIcon, setShowIcon] = useState(false);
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

  // Keep max >= min when min changes
  function setMin(n: number) {
    const v = Math.max(1, n || 1);
    setEventLength(v);
    if (eventLengthMax < v) setEventLengthMax(v);
  }
  function setMax(n: number) {
    const v = Math.max(eventLength, n || eventLength);
    setEventLengthMax(v);
  }

  // --- Presets ---
  function applyWeekendPreset() {
    setAllowedStartDays([5, 6]);
    setEventLength(2);
    setEventLengthMax(3);
  }
  function applyWeekendPlusHolidaysPreset() {
    applyWeekendPreset();
    addHolidaysInRange();
  }
  function applySingleDayPreset() {
    setEventLength(1);
    setEventLengthMax(1);
    // Leave allowedStartDays alone — user picks which day of week they want.
  }

  function addHolidaysInRange() {
    const rangeStart = parseDate(startDate);
    const rangeEnd = parseDate(endDate);
    const holidays = getUSHolidaysInRange(rangeStart, rangeEnd);
    // Dedupe against existing blocks by startDate
    const existingStarts = new Set(specialBlocks.map(sb => sb.startDate));
    const additions = holidays
      .filter(h => !existingStarts.has(h.startDate))
      .map(h => ({ startDate: h.startDate, length: h.length, label: h.name }));
    if (additions.length > 0) {
      setSpecialBlocks([...specialBlocks, ...additions]);
      setShowSpecial(true); // reveal the section so the user sees what landed
    }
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
    fd.set('eventLengthMax', String(eventLengthMax));
    if (groupSize.trim() !== '') fd.set('groupSize', groupSize);
    if (requireAllAttendees) fd.set('requireAllAttendees', '1');
    if (iconName) fd.set('iconName', iconName);
    if (iconColor) fd.set('iconColor', iconColor);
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
        <div className="flex gap-2 items-center">
          {iconName && (
            <div className="w-10 h-10 rounded-md border border-border flex items-center justify-center shrink-0">
              <EventIcon name={iconName} color={iconColor} size={20} />
            </div>
          )}
          <input value={title} onChange={e => setTitle(e.target.value)} className="flex-1" placeholder="Bachelor weekend at the beach" required />
        </div>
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

      {/* Presets */}
      <div>
        <div className="text-xs uppercase tracking-wider text-fg-muted mb-2">Quick start</div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={applyWeekendPreset}
            className="px-3 py-1.5 rounded-full border border-border text-sm hover:bg-bg-subtle">
            Weekend
          </button>
          <button type="button" onClick={applyWeekendPlusHolidaysPreset}
            className="px-3 py-1.5 rounded-full border border-border text-sm hover:bg-bg-subtle">
            Weekend + US holidays
          </button>
          <button type="button" onClick={applySingleDayPreset}
            className="px-3 py-1.5 rounded-full border border-border text-sm hover:bg-bg-subtle">
            Single day
          </button>
        </div>
        <p className="text-xs text-fg-subtle mt-2">
          Shortcuts that fill in the fields below. You can still edit anything after.
        </p>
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

      <div className="grid grid-cols-3 gap-3">
        <div>
          <label className="block text-sm text-fg-muted mb-1.5">Min length (days)</label>
          <input type="number" min={1} max={30} value={eventLength}
            onChange={e => setMin(Number(e.target.value))} className="w-full" />
        </div>
        <div>
          <label className="block text-sm text-fg-muted mb-1.5">Max length (days)</label>
          <input type="number" min={eventLength} max={30} value={eventLengthMax}
            onChange={e => setMax(Number(e.target.value))} className="w-full" />
        </div>
        <div>
          <label className="block text-sm text-fg-muted mb-1.5">Expected attendees</label>
          <input type="number" min={2} max={50} value={groupSize}
            placeholder="Optional"
            onChange={e => setGroupSize(e.target.value)} className="w-full" />
        </div>
      </div>
      {eventLengthMax > eventLength && (
        <p className="text-xs text-fg-subtle -mt-3">
          Flexible length: each start date shows as a single option labeled &quot;{eventLength}–{eventLengthMax} day trip&quot;. The group can decide the actual length later.
        </p>
      )}

      {/* Attendance mode */}
      <div className="border border-border rounded-md p-3">
        <label className="flex items-start gap-3 cursor-pointer">
          <input
            type="checkbox"
            checked={requireAllAttendees}
            onChange={e => setRequireAllAttendees(e.target.checked)}
            className="mt-1 shrink-0"
            style={{ width: 16, height: 16 }}
          />
          <div className="flex-1">
            <div className="text-sm font-medium">Everyone needs to be there</div>
            <p className="text-xs text-fg-subtle mt-1">
              A date drops out of everyone&apos;s options as soon as one person marks it a hard no. Good for small trips where the whole group has to make it.
            </p>
          </div>
        </label>
      </div>

      {/* Icon */}
      <div className="border border-border rounded-md">
        <button type="button" onClick={() => setShowIcon(!showIcon)}
          className="w-full flex items-center justify-between p-3 text-left">
          <span className="flex items-center gap-2">
            <span className={`text-fg-subtle transition-transform ${showIcon ? 'rotate-90' : ''}`}>›</span>
            <span className="text-sm font-medium">Icon</span>
            <span className="text-xs text-fg-subtle">
              {iconName ? (
                <span className="inline-flex items-center gap-1.5">
                  <EventIcon name={iconName} color={iconColor} size={14} />
                  {iconName}
                </span>
              ) : 'Optional'}
            </span>
          </span>
        </button>
        {showIcon && (
          <div className="p-3 pt-0">
            <IconPicker iconName={iconName} iconColor={iconColor} onChange={(n, c) => { setIconName(n); setIconColor(c); }} />
          </div>
        )}
      </div>

      {/* Special dates */}
      <div className="border border-border rounded-md">
        <button
          type="button"
          onClick={() => setShowSpecial(!showSpecial)}
          className="w-full flex items-center justify-between p-3 text-left"
        >
          <span className="flex items-center gap-2">
            <span className={`text-fg-subtle transition-transform ${showSpecial ? 'rotate-90' : ''}`}>›</span>
            <span className="text-sm font-medium">Add one-off date options</span>
            <span className="text-xs text-fg-subtle">
              {specialBlocks.length > 0 ? `${specialBlocks.length} added` : 'Optional'}
            </span>
          </span>
        </button>
        {showSpecial && (
          <div className="p-3 pt-0 space-y-3">
            <div className="bg-bg-subtle rounded-md p-3 space-y-2">
              <p className="text-xs text-fg-muted font-medium">What is this for?</p>
              <p className="text-xs text-fg-subtle">
                Add specific dates that don&apos;t fit the rules above. Common uses:
              </p>
              <ul className="text-xs text-fg-subtle list-disc list-inside space-y-1 ml-1">
                <li>A holiday weekend that can be longer than normal (3-day Memorial Day weekend when your usual trip is 2 days)</li>
                <li>A specific week you&apos;re off work</li>
                <li>Any other one-off date you want the group to consider</li>
              </ul>
              <p className="text-xs text-fg-subtle">
                Each entry shows up as an extra option alongside the regular dates.
              </p>
            </div>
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
            <div className="flex gap-3 flex-wrap">
              <button type="button" onClick={addSpecial}
                className="text-sm text-accent-fg hover:underline">+ Add a date</button>
              <button type="button" onClick={addHolidaysInRange}
                className="text-sm text-accent-fg hover:underline">+ Add US holidays in range</button>
            </div>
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
          eventLengthMax={eventLengthMax}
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
