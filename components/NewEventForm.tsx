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
type Mode = 'weekend' | 'week' | 'single-day' | 'custom';

const STEPS = ['Basics', 'Timing', 'Guests'] as const;

export default function NewEventForm() {
  const today = new Date().toISOString().slice(0, 10);
  const defaultEnd = (() => {
    const d = new Date();
    d.setMonth(d.getMonth() + 2);
    return d.toISOString().slice(0, 10);
  })();

  const [step, setStep] = useState(0);  // 0 | 1 | 2

  // Basics
  const [title, setTitle] = useState('');
  const [iconName, setIconName] = useState<string | null>(null);
  const [iconColor, setIconColor] = useState<string | null>(null);
  const [startDate, setStartDate] = useState(today);
  const [endDate, setEndDate] = useState(defaultEnd);

  // Timing
  const [mode, setMode] = useState<Mode>('weekend');
  const [allowedStartDays, setAllowedStartDays] = useState<number[]>([6]); // Sat
  const [eventLength, setEventLength] = useState(2);
  const [eventLengthMax, setEventLengthMax] = useState(2);
  const [addHolidays, setAddHolidays] = useState(false);
  const [specialBlocks] = useState<SpecialBlock[]>([]);

  // Guests
  const [groupSize, setGroupSize] = useState<string>('');
  const [requireAllAttendees, setRequireAllAttendees] = useState(false);

  const [showIcon, setShowIcon] = useState(false);
  const [error, setError] = useState('');
  const [pending, startTransition] = useTransition();

  function selectMode(m: Mode) {
    setMode(m);
    if (m === 'weekend') {
      setAllowedStartDays([6]); // Sat only
      setEventLength(2);
      setEventLengthMax(2);
    } else if (m === 'week') {
      setAllowedStartDays([0]); // Sun only
      setEventLength(7);
      setEventLengthMax(7);
    } else if (m === 'single-day') {
      setEventLength(1);
      setEventLengthMax(1);
    }
    // 'custom' keeps whatever's there
  }

  function toggleDay(d: number) {
    setAllowedStartDays(prev => prev.includes(d) ? prev.filter(x => x !== d) : [...prev, d]);
  }
  function setMin(n: number) {
    const v = Math.max(1, n || 1);
    setEventLength(v);
    if (eventLengthMax < v) setEventLengthMax(v);
  }
  function setMax(n: number) {
    const v = Math.max(eventLength, n || eventLength);
    setEventLengthMax(v);
  }

  // Effective specials = user-added + auto-holidays (deduped by startDate)
  const effectiveSpecialBlocks: SpecialBlock[] = (() => {
    if (!addHolidays) return specialBlocks;
    const existing = new Set(specialBlocks.map(sb => sb.startDate));
    const holidays = getUSHolidaysInRange(parseDate(startDate), parseDate(endDate))
      .filter(h => !existing.has(h.startDate))
      .map(h => ({ startDate: h.startDate, length: h.length, label: h.name }));
    return [...specialBlocks, ...holidays];
  })();
  const holidayCount = effectiveSpecialBlocks.length - specialBlocks.length;

  function canAdvance(from: number): boolean {
    if (from === 0) return title.trim().length > 0 && endDate >= startDate;
    if (from === 1) {
      if (mode === 'weekend') return true;
      return allowedStartDays.length > 0 && eventLength >= 1 && eventLengthMax >= eventLength;
    }
    return true;
  }

  async function submit() {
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
    fd.set('specialBlocks', JSON.stringify(effectiveSpecialBlocks));

    startTransition(async () => {
      const res = await createEvent(fd);
      if (res?.error) setError(res.error);
    });
  }

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Progress: compact on mobile (circles + current label only), full on desktop */}
      <div className="flex items-center gap-2">
        {STEPS.map((label, i) => {
          const active = i === step;
          const done = i < step;
          return (
            <div key={label} className="flex items-center gap-2 flex-1 min-w-0">
              <div
                className={`w-6 h-6 sm:w-7 sm:h-7 rounded-full flex items-center justify-center text-xs font-medium shrink-0 ${
                  done ? 'bg-fg text-bg' :
                  active ? 'bg-accent text-white' :
                  'bg-bg-muted text-fg-subtle'
                }`}
              >
                {done ? '✓' : i + 1}
              </div>
              <div className={`text-xs sm:text-sm truncate ${active ? 'font-medium text-fg' : 'text-fg-muted hidden sm:block'}`}>{label}</div>
              {i < STEPS.length - 1 && <div className="flex-1 h-px bg-border" />}
            </div>
          );
        })}
      </div>

      {/* Step 0: Basics */}
      {step === 0 && (
        <div className="space-y-4 sm:space-y-5">
          <div>
            <label className="block text-sm text-fg-muted mb-1.5">What are you planning?</label>
            <div className="flex gap-2 items-center">
              {iconName && (
                <div className="w-10 h-10 rounded-md border border-border flex items-center justify-center shrink-0">
                  <EventIcon name={iconName} color={iconColor} size={20} />
                </div>
              )}
              <input
                autoFocus
                value={title}
                onChange={e => setTitle(e.target.value)}
                className="flex-1"
                placeholder="Bachelor weekend at the beach"
              />
            </div>
          </div>

          <div className="border border-border rounded-md">
            <button type="button" onClick={() => setShowIcon(!showIcon)}
              className="w-full flex items-center justify-between p-3 text-left">
              <span className="flex items-center gap-2">
                <span className={`text-fg-subtle transition-transform ${showIcon ? 'rotate-90' : ''}`}>›</span>
                <span className="text-sm font-medium">Pick an icon</span>
                <span className="text-xs text-fg-subtle">Optional</span>
              </span>
            </button>
            {showIcon && (
              <div className="p-3 pt-0">
                <IconPicker iconName={iconName} iconColor={iconColor} onChange={(n, c) => { setIconName(n); setIconColor(c); }} />
              </div>
            )}
          </div>

          <div>
            <label className="block text-sm text-fg-muted mb-1.5">When&apos;s your scheduling window?</label>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <div className="text-xs text-fg-subtle mb-1">From</div>
                <input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} className="w-full" />
              </div>
              <div>
                <div className="text-xs text-fg-subtle mb-1">To</div>
                <input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} className="w-full" />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Step 1: Timing */}
      {step === 1 && (
        <div className="space-y-4 sm:space-y-5">
          <div>
            <label className="block text-sm text-fg-muted mb-2">What kind of event is this?</label>
            <div className="space-y-2">
              <ModeCard
                selected={mode === 'weekend'}
                onClick={() => selectMode('weekend')}
                title="Weekend"
                subtitle="Saturday & Sunday — one option per week"
              />
              <ModeCard
                selected={mode === 'week'}
                onClick={() => selectMode('week')}
                title="Week"
                subtitle="A full week, Sunday to Saturday"
              />
              <ModeCard
                selected={mode === 'single-day'}
                onClick={() => selectMode('single-day')}
                title="Single day"
                subtitle="One day — you pick which days of the week work"
              />
              <ModeCard
                selected={mode === 'custom'}
                onClick={() => selectMode('custom')}
                title="Multi-day custom"
                subtitle="Pick start days and length range"
              />
            </div>
          </div>

          {mode === 'single-day' && (
            <div>
              <label className="block text-sm text-fg-muted mb-2">Which days of the week work?</label>
              <div className="flex gap-1.5">
                {DAY_LABELS.map((label, idx) => {
                  const active = allowedStartDays.includes(idx);
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => toggleDay(idx)}
                      className={`flex-1 py-2 text-xs font-medium rounded-md border transition ${
                        active ? 'bg-fg text-bg border-fg' : 'bg-bg text-fg-muted border-border hover:border-fg-subtle hover:text-fg'
                      }`}
                    >{label}</button>
                  );
                })}
              </div>
            </div>
          )}

          {mode === 'custom' && (
            <>
              <div>
                <label className="block text-sm text-fg-muted mb-2">Allowed start days</label>
                <div className="flex gap-1.5">
                  {DAY_LABELS.map((label, idx) => {
                    const active = allowedStartDays.includes(idx);
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => toggleDay(idx)}
                        className={`flex-1 py-2 text-xs font-medium rounded-md border transition ${
                          active ? 'bg-fg text-bg border-fg' : 'bg-bg text-fg-muted border-border hover:border-fg-subtle hover:text-fg'
                        }`}
                      >{label}</button>
                    );
                  })}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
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
              </div>
              {eventLengthMax > eventLength && (
                <p className="text-xs text-fg-subtle">
                  Each start date is one option labeled &quot;{eventLength}–{eventLengthMax} day trip&quot;.
                </p>
              )}
            </>
          )}

          {(mode === 'weekend' || mode === 'custom') && (
            <div className="border border-border rounded-md p-3">
              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={addHolidays}
                  onChange={e => setAddHolidays(e.target.checked)}
                  className="mt-1 shrink-0"
                  style={{ width: 16, height: 16 }}
                />
                <div className="flex-1">
                  <div className="text-sm font-medium">Also include US holiday weekends</div>
                  <p className="text-xs text-fg-subtle mt-1">
                    Adds Memorial Day, Labor Day, Thanksgiving, etc. in your date range as extra options.
                  </p>
                  {addHolidays && holidayCount > 0 && (
                    <p className="text-xs text-accent-fg mt-2">
                      {holidayCount} holiday {holidayCount === 1 ? 'weekend' : 'weekends'} in range
                    </p>
                  )}
                </div>
              </label>
            </div>
          )}

          <div>
            <div className="text-xs uppercase tracking-wider text-fg-muted mb-2">Preview</div>
            <CalendarPreview
              startDate={startDate}
              endDate={endDate}
              allowedStartDays={allowedStartDays}
              eventLength={eventLength}
              eventLengthMax={eventLengthMax}
              specialBlocks={effectiveSpecialBlocks}
            />
          </div>
        </div>
      )}

      {/* Step 2: Guests */}
      {step === 2 && (
        <div className="space-y-4 sm:space-y-5">
          <div>
            <label className="block text-sm text-fg-muted mb-1.5">Do you know how many people?</label>
            <input
              type="number"
              min={2} max={50}
              value={groupSize}
              placeholder="Optional — leave blank if unsure"
              onChange={e => setGroupSize(e.target.value)}
              className="w-full"
            />
            <p className="text-xs text-fg-subtle mt-1.5">
              A rough estimate is fine. More people can still respond.
            </p>
          </div>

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

          <div className="rounded-md bg-bg-subtle p-3 text-sm text-fg-muted">
            <p className="font-medium text-fg mb-1">What happens next</p>
            <p className="text-xs">
              After you create the event, you&apos;ll get a share link for the group. You can also take the first pass yourself to rule out dates that don&apos;t work for you — it&apos;s optional but gets things moving.
            </p>
          </div>
        </div>
      )}

      {error && <div className="text-sm text-danger-fg">{error}</div>}

      {/* Nav */}
      <div className="flex gap-2 pt-4 border-t border-border">
        {step > 0 && (
          <button type="button" onClick={() => setStep(step - 1)}
            className="px-3 py-2 rounded-md border border-border text-sm">
            Back
          </button>
        )}
        <div className="flex-1" />
        {step < 2 ? (
          <button
            type="button"
            onClick={() => setStep(step + 1)}
            disabled={!canAdvance(step)}
            className="px-4 py-2 rounded-md bg-fg text-bg text-sm font-medium disabled:opacity-50"
          >Next →</button>
        ) : (
          <button
            type="button"
            onClick={submit}
            disabled={pending}
            className="px-4 py-2 rounded-md bg-fg text-bg text-sm font-medium disabled:opacity-50"
          >{pending ? 'Creating…' : 'Create event'}</button>
        )}
      </div>
    </div>
  );
}

function ModeCard({ selected, onClick, title, subtitle }: {
  selected: boolean;
  onClick: () => void;
  title: string;
  subtitle: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`w-full text-left rounded-md border p-3 transition ${
        selected
          ? 'border-accent bg-accent-bg'
          : 'border-border bg-bg hover:border-fg-subtle'
      }`}
    >
      <div className="flex items-start gap-3">
        <div className={`w-4 h-4 rounded-full border-2 mt-0.5 shrink-0 flex items-center justify-center ${
          selected ? 'border-accent' : 'border-border'
        }`}>
          {selected && <div className="w-2 h-2 bg-accent rounded-full" />}
        </div>
        <div className="flex-1">
          <div className={`text-sm font-medium ${selected ? 'text-accent-fg' : 'text-fg'}`}>{title}</div>
          <div className={`text-xs mt-0.5 ${selected ? 'text-accent-fg' : 'text-fg-subtle'}`}>{subtitle}</div>
        </div>
      </div>
    </button>
  );
}
