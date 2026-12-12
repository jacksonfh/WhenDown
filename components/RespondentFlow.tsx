'use client';

import { useState, useTransition } from 'react';
import { generateCandidates, describeCandidate } from '@/lib/candidates';
import { submitResponse } from '@/app/actions';
import CalendarPreview from './CalendarPreview';
import EventIcon from './EventIcon';
import MiniMonth from './MiniMonth';
import type { EventRow, SpecialBlockRow, Candidate } from '@/types';

type Stage = 'name' | 'pick' | 'rank' | 'done';
type Mode = 'swipe' | 'calendar';
type Decision = 'yes' | 'no';

type Props = {
  event: EventRow;
  specials: SpecialBlockRow[];
  shareCode: string;
  priorResponseCount?: number;
  priorResponders?: string[];
  hardNosByCandidate?: Record<string, string[]>;  // candidateId -> names who hard-no'd
};

export default function RespondentFlow({
  event,
  specials,
  shareCode,
  priorResponseCount = 0,
  priorResponders = [],
  hardNosByCandidate = {},
}: Props) {
  const allCandidates = generateCandidates(event, specials);

  // If require_all_attendees is on, filter out candidates that have at least one hard-no.
  const eliminatedIds = new Set(
    Object.entries(hardNosByCandidate)
      .filter(([, names]) => names.length > 0)
      .map(([id]) => id),
  );
  const candidates = event.require_all_attendees
    ? allCandidates.filter(c => !eliminatedIds.has(c.id))
    : allCandidates;
  const eliminatedCount = allCandidates.length - candidates.length;

  const [stage, setStage] = useState<Stage>('name');
  const [mode, setMode] = useState<Mode>('swipe');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [decisions, setDecisions] = useState<Record<string, Decision>>({});
  const [cardIdx, setCardIdx] = useState(0);
  const [rankOrder, setRankOrder] = useState<string[]>([]);
  const [favoriteId, setFavoriteId] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [pending, startTransition] = useTransition();

  // Edge case: everything got ruled out
  if (candidates.length === 0 && stage !== 'done') {
    return (
      <div className="max-w-sm mx-auto py-8 space-y-3 text-center">
        <h1 className="text-xl font-medium">{event.title}</h1>
        <div className="rounded-md bg-bg-subtle p-4 text-sm text-fg-muted space-y-2">
          <p className="font-medium text-fg">No dates left that work for everyone</p>
          <p>Every option has been ruled out by at least one prior response. Ask the organizer about adjusting the date range or adding more options.</p>
        </div>
      </div>
    );
  }

  if (stage === 'name') {
    return (
      <div className="max-w-sm mx-auto py-2 sm:py-6 space-y-4">
        <div className="flex items-center gap-3">
          {event.icon_name && (
            <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-md bg-bg-subtle flex items-center justify-center shrink-0">
              <EventIcon name={event.icon_name} color={event.icon_color} size={22} />
            </div>
          )}
          <div className="min-w-0">
            <h1 className="text-xl font-medium truncate">{event.title}</h1>
            <p className="text-sm text-fg-muted mt-1">Enter your name to start.</p>
          </div>
        </div>

        {priorResponseCount > 0 && (
          <div className="bg-bg-subtle rounded-md p-3 text-sm text-fg-muted space-y-1">
            <div>
              {priorResponseCount === 1
                ? `${priorResponders[0]} has already responded.`
                : `${priorResponseCount} people have already responded${priorResponders.length > 0 ? ` (${priorResponders.slice(0, 3).join(', ')}${priorResponders.length > 3 ? ', …' : ''})` : ''}.`}
            </div>
            {event.require_all_attendees && eliminatedCount > 0 && (
              <div className="text-xs text-fg-subtle">
                {eliminatedCount} {eliminatedCount === 1 ? 'date is' : 'dates are'} already off the table — you&apos;ll see what&apos;s left.
              </div>
            )}
          </div>
        )}
        <input
          autoFocus
          value={name}
          onChange={e => setName(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter' && name.trim()) setStage('pick'); }}
          placeholder="Your name"
          className="w-full text-base"
        />
        <button
          disabled={!name.trim()}
          onClick={() => { setName(name.trim()); setStage('pick'); }}
          className="w-full px-4 py-2.5 rounded-md bg-fg text-bg text-sm font-medium disabled:opacity-50"
        >Continue</button>
      </div>
    );
  }

  if (stage === 'done') {
    return (
      <div className="text-center py-12 space-y-3">
        <div className="inline-flex w-14 h-14 rounded-full bg-success-bg items-center justify-center mb-2">
          <span className="text-success-fg text-2xl">✓</span>
        </div>
        <h1 className="text-xl font-medium">Submitted</h1>
        <p className="text-sm text-fg-muted">Thanks {name}! The group will see your picks.</p>
      </div>
    );
  }

  if (stage === 'rank') {
    return <RankStage
      candidates={candidates}
      yesIds={rankOrder}
      favoriteId={favoriteId}
      setFavoriteId={setFavoriteId}
      setRankOrder={setRankOrder}
      onBack={() => setStage('pick')}
      onSubmit={() => {
        if (!favoriteId) return;
        const ranks: Record<string, number> = { [favoriteId]: 1 };
        const ordered = rankOrder.filter(id => id !== favoriteId);
        ordered.forEach((id, i) => { ranks[id] = i + 2; });
        const picks = [
          ...Object.entries(ranks).map(([candidateId, rank]) => ({
            candidateId, decision: 'yes' as const, rank,
          })),
          ...Object.entries(decisions)
            .filter(([_, v]) => v === 'no')
            .map(([candidateId]) => ({ candidateId, decision: 'no' as const })),
        ];

        startTransition(async () => {
          const res = await submitResponse({ shareCode, name, email, picks });
          if (res?.error) setError(res.error);
          else setStage('done');
        });
      }}
      pending={pending}
      error={error}
      email={email}
      setEmail={setEmail}
    />;
  }

  const reviewed = candidates.filter(c => decisions[c.id]).length;
  const yesCount = candidates.filter(c => decisions[c.id] === 'yes').length;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 min-w-0">
          {event.icon_name && (
            <div className="w-9 h-9 rounded-md bg-bg-subtle flex items-center justify-center shrink-0">
              <EventIcon name={event.icon_name} color={event.icon_color} size={18} />
            </div>
          )}
          <div className="min-w-0">
            <h1 className="text-lg font-medium truncate">{event.title}</h1>
            <p className="text-sm text-fg-muted">Hi {name} — are you free?</p>
          </div>
        </div>
        <div className="flex gap-1 p-1 bg-bg-subtle rounded-md">
          {(['swipe', 'calendar'] as Mode[]).map(m => (
            <button key={m} onClick={() => setMode(m)}
              className={`px-3 py-1 text-xs font-medium rounded ${mode === m ? 'bg-bg' : 'text-fg-muted'}`}>
              {m === 'swipe' ? 'Swipe' : 'Calendar'}
            </button>
          ))}
        </div>
      </div>

      {mode === 'swipe' ? (
        <SwipeDeck
          candidates={candidates}
          cardIdx={cardIdx}
          onDecide={(id, choice) => {
            setDecisions(d => ({ ...d, [id]: choice }));
            setCardIdx(i => i + 1);
          }}
        />
      ) : (
        <CalendarPreview
          startDate={event.start_date}
          endDate={event.end_date}
          allowedStartDays={event.allowed_start_days}
          eventLength={event.event_length}
          specialBlocks={specials.map(s => ({ startDate: s.start_date, length: s.length, label: s.label ?? undefined }))}
          decisions={decisions}
          mode="respond"
          onCellClick={id => {
            const cur = decisions[id];
            const next = !cur ? 'yes' : cur === 'yes' ? 'no' : null;
            const copy = { ...decisions };
            if (next) copy[id] = next;
            else delete copy[id];
            setDecisions(copy);
          }}
        />
      )}

      <div className="flex items-center justify-between gap-3 pt-2">
        <div className="text-xs text-fg-muted flex items-center gap-2 min-w-0">
          <span className="truncate">
            {reviewed} of {candidates.length} reviewed · {yesCount} available
          </span>
          {mode === 'swipe' && cardIdx > 0 && (
            <button
              type="button"
              onClick={() => {
                const prevCard = candidates[cardIdx - 1];
                if (!prevCard) return;
                const next = { ...decisions };
                delete next[prevCard.id];
                setDecisions(next);
                setCardIdx(cardIdx - 1);
              }}
              className="text-accent-fg hover:underline whitespace-nowrap"
            >Undo</button>
          )}
        </div>
        <button
          disabled={yesCount === 0}
          onClick={() => {
            const ids = candidates.filter(c => decisions[c.id] === 'yes').map(c => c.id);
            setRankOrder(ids);
            setFavoriteId(null);
            setStage('rank');
          }}
          className="px-3 py-1.5 rounded-md bg-fg text-bg text-sm font-medium disabled:opacity-50 shrink-0"
        >Next →</button>
      </div>
    </div>
  );
}

function SwipeDeck({
  candidates, cardIdx, onDecide,
}: { candidates: Candidate[]; cardIdx: number; onDecide: (id: string, c: Decision) => void }) {
  const remaining = candidates.slice(cardIdx, cardIdx + 3);
  if (remaining.length === 0) {
    return (
      <div className="text-center py-10 bg-bg-subtle rounded-lg">
        <p className="font-medium">All swiped</p>
        <p className="text-sm text-fg-muted mt-1">Continue to ranking.</p>
      </div>
    );
  }

  const top = remaining[0];

  return (
    <div className="space-y-3">
      <div className="relative h-[280px] sm:h-80">
        {[...remaining].reverse().map((c, i) => {
          const depth = remaining.length - 1 - i;
          const isTop = depth === 0;
          const d = describeCandidate(c);
          return (
            <div
              key={c.id}
              className="absolute inset-0 bg-bg border border-border rounded-lg p-4 sm:p-5 flex flex-col items-center justify-between"
              style={{
                transform: `translateY(${depth * 6}px) scale(${1 - depth * 0.03})`,
                zIndex: isTop ? 3 : 3 - depth,
                opacity: isTop ? 1 : 0.5,
              }}
            >
              <div className="flex flex-col items-center">
                {c.isSpecial && c.label && (
                  <span className="text-xs text-fg-subtle mb-1">{c.label}</span>
                )}
                <div className="text-xs text-fg-muted mb-1">{d.secondary}</div>
                <div className="text-lg font-medium text-center">{d.primary}</div>
              </div>
              <MiniMonth
                month={c.start}
                highlights={[{ start: c.start, length: c.length }]}
              />
            </div>
          );
        })}
      </div>

      <div className="flex gap-2">
        <button onClick={() => onDecide(top.id, 'no')}
          className="flex-1 py-3 rounded-md border border-danger/40 text-danger-fg font-medium hover:bg-danger-bg">
          ✕ Hard no
        </button>
        <button onClick={() => onDecide(top.id, 'yes')}
          className="flex-1 py-3 rounded-md border border-success/40 text-success-fg font-medium hover:bg-success-bg">
          ✓ Available
        </button>
      </div>
    </div>
  );
}

function RankStage({
  candidates, yesIds, favoriteId, setFavoriteId, setRankOrder,
  onBack, onSubmit, pending, error, email, setEmail,
}: {
  candidates: Candidate[];
  yesIds: string[];
  favoriteId: string | null;
  setFavoriteId: (id: string | null) => void;
  setRankOrder: (ids: string[]) => void;
  onBack: () => void;
  onSubmit: () => void;
  pending: boolean;
  error: string;
  email: string;
  setEmail: (s: string) => void;
}) {
  const byId = Object.fromEntries(candidates.map(c => [c.id, c]));
  const others = yesIds.filter(id => id !== favoriteId);

  const moveUp = (idx: number) => {
    if (idx === 0) return;
    const next = [...yesIds];
    const a = next.findIndex(id => id === others[idx]);
    const b = next.findIndex(id => id === others[idx - 1]);
    [next[a], next[b]] = [next[b], next[a]];
    setRankOrder(next);
  };
  const moveDown = (idx: number) => {
    if (idx >= others.length - 1) return;
    const next = [...yesIds];
    const a = next.findIndex(id => id === others[idx]);
    const b = next.findIndex(id => id === others[idx + 1]);
    [next[a], next[b]] = [next[b], next[a]];
    setRankOrder(next);
  };

  // Group yes candidates by month for the overview calendar
  const monthsWithPicks: Map<string, { month: Date; picks: Candidate[] }> = new Map();
  for (const id of yesIds) {
    const c = byId[id];
    if (!c) continue;
    const key = `${c.start.getFullYear()}-${c.start.getMonth()}`;
    if (!monthsWithPicks.has(key)) {
      monthsWithPicks.set(key, {
        month: new Date(c.start.getFullYear(), c.start.getMonth(), 1),
        picks: [],
      });
    }
    monthsWithPicks.get(key)!.picks.push(c);
  }
  const monthEntries = [...monthsWithPicks.values()].sort(
    (a, b) => a.month.getTime() - b.month.getTime(),
  );

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-lg font-medium">Rank your picks</h1>
        <p className="text-sm text-fg-muted">Pick a favorite. Order more if you want.</p>
      </div>

      {/* Overview calendar — all picks at a glance */}
      {monthEntries.length > 0 && (
        <div className="bg-bg-subtle rounded-lg p-3">
          <div className="text-[11px] text-fg-muted text-center mb-2 uppercase tracking-wide font-medium">
            Your picks
          </div>
          <div className="flex gap-4 flex-wrap justify-center">
            {monthEntries.map(({ month, picks }) => (
              <MiniMonth
                key={`${month.getFullYear()}-${month.getMonth()}`}
                month={month}
                highlights={picks.map(c => ({
                  start: c.start,
                  length: c.length,
                  variant: c.id === favoriteId ? 'favorite' : 'picked',
                }))}
              />
            ))}
          </div>
          <div className="flex gap-3 justify-center mt-2 text-[10px] text-fg-subtle">
            <span className="flex items-center gap-1">
              <span className="inline-block w-2.5 h-2.5 rounded-sm" style={{ background: 'hsl(var(--accent))' }} />
              Favorite
            </span>
            <span className="flex items-center gap-1">
              <span className="inline-block w-2.5 h-2.5 rounded-sm" style={{ background: 'hsl(var(--accent-bg))' }} />
              Other picks
            </span>
          </div>
        </div>
      )}

      <div>
        <div className="text-xs uppercase tracking-wider text-fg-muted mb-2">Favorite (required)</div>
        {favoriteId && byId[favoriteId] ? (
          <div className="flex items-center gap-3 p-3 bg-accent-bg/50 border border-accent/30 rounded-md">
            <span className="text-accent-fg">★</span>
            <div className="flex-1 font-medium">{describeCandidate(byId[favoriteId]).primary}</div>
            <button onClick={() => setFavoriteId(null)} className="text-sm text-fg-muted hover:text-fg">Change</button>
          </div>
        ) : (
          <div className="p-3 border border-dashed border-border rounded-md text-sm text-fg-muted text-center">
            Tap a ☆ below to mark your favorite
          </div>
        )}
      </div>

      <div>
        <div className="text-xs uppercase tracking-wider text-fg-muted mb-2">Also good (optional)</div>
        <div className="space-y-1.5">
          {others.map((id, idx) => {
            const c = byId[id];
            if (!c) return null;
            return (
              <div key={id} className="flex items-center gap-2 p-2.5 bg-bg border border-border rounded-md">
                <button onClick={() => setFavoriteId(id)}
                  className="text-fg-subtle hover:text-accent-fg p-1" title="Make favorite">☆</button>
                <div className="flex-1 text-sm font-medium">{describeCandidate(c).primary}</div>
                {c.isSpecial && c.label && <span className="text-xs text-fg-subtle">{c.label}</span>}
                <span className="text-xs text-fg-subtle">#{idx + 2}</span>
                <div className="flex gap-1">
                  <button onClick={() => moveUp(idx)} disabled={idx === 0}
                    className="px-2 py-0.5 text-fg-muted hover:text-fg disabled:opacity-30">↑</button>
                  <button onClick={() => moveDown(idx)} disabled={idx === others.length - 1}
                    className="px-2 py-0.5 text-fg-muted hover:text-fg disabled:opacity-30">↓</button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="border-t border-border pt-4">
        <label className="block text-xs text-fg-muted mb-1.5">
          Want to edit later? Add an email (optional)
        </label>
        <input type="email" value={email} onChange={e => setEmail(e.target.value)}
          placeholder="you@example.com" className="w-full" />
        <p className="text-xs text-fg-subtle mt-1.5">
          We&apos;ll send you a link to come back and change your picks. Skip = anonymous, final.
        </p>
      </div>

      {error && <div className="text-sm text-danger-fg">{error}</div>}

      <div className="flex gap-2">
        <button onClick={onBack} className="px-3 py-2 rounded-md border border-border text-sm">Back</button>
        <button
          onClick={onSubmit}
          disabled={!favoriteId || pending}
          className="flex-1 px-4 py-2 rounded-md bg-fg text-bg text-sm font-medium disabled:opacity-50"
        >
          {pending ? 'Submitting…' : favoriteId ? 'Submit' : 'Pick a favorite to submit'}
        </button>
      </div>
    </div>
  );
}
