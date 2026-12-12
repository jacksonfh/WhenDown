import { notFound, redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { generateCandidates, describeCandidate } from '@/lib/candidates';
import { scoreCandidates } from '@/lib/scoring';
import CopyButton from '@/components/CopyButton';
import EventIcon from '@/components/EventIcon';
import DeleteEventButton from '@/components/DeleteEventButton';
import type { EventRow, SpecialBlockRow, ResponseRow, ResponsePickRow } from '@/types';

export default async function AdminPage({
  params,
  searchParams,
}: {
  params: Promise<{ adminCode: string }>;
  searchParams: Promise<{ new?: string }>;
}) {
  const { adminCode } = await params;
  const { new: isNew } = await searchParams;

  const supabase = await createClient();

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/auth/login');

  const { data: event } = await supabase
    .from('events')
    .select('*')
    .eq('admin_code', adminCode)
    .single<EventRow>();

  if (!event) notFound();
  if (event.creator_user_id !== user.id) notFound();

  const { data: specials } = await supabase
    .from('special_blocks')
    .select('*')
    .eq('event_id', event.id);

  const { data: responses } = await supabase
    .from('responses')
    .select('*')
    .eq('event_id', event.id)
    .order('created_at', { ascending: true });

  const responseIds = (responses ?? []).map(r => r.id);
  const { data: picks } = responseIds.length > 0
    ? await supabase.from('response_picks').select('*').in('response_id', responseIds)
    : { data: [] };

  const responsesWithPicks = (responses ?? []).map(r => ({
    ...r,
    picks: ((picks ?? []) as ResponsePickRow[]).filter(p => p.response_id === r.id),
  })) as (ResponseRow & { picks: ResponsePickRow[] })[];

  const allCandidates = generateCandidates(event, (specials ?? []) as SpecialBlockRow[]);

  // When require_all_attendees is on, eliminated candidates don't belong in the
  // ranking. Track them separately so we can show the creator what got cut.
  const hardNoIds = new Set<string>();
  for (const p of (picks ?? []) as ResponsePickRow[]) {
    if (p.decision === 'no') hardNoIds.add(p.candidate_id);
  }
  const candidates = event.require_all_attendees
    ? allCandidates.filter(c => !hardNoIds.has(c.id))
    : allCandidates;
  const eliminatedCandidates = event.require_all_attendees
    ? allCandidates.filter(c => hardNoIds.has(c.id))
    : [];

  const ranked = scoreCandidates(candidates, responsesWithPicks);
  const top3 = ranked.slice(0, 3);

  const shareUrl = `${process.env.NEXT_PUBLIC_APP_URL}/e/${event.share_code}`;

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="flex items-center gap-3">
        {event.icon_name && (
          <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-md bg-bg-subtle flex items-center justify-center shrink-0">
            <EventIcon name={event.icon_name} color={event.icon_color} size={22} />
          </div>
        )}
        <div>
          <h1 className="text-xl font-medium">{event.title}</h1>
          <p className="text-sm text-fg-muted mt-1">
            {(() => {
              const got = responses?.length ?? 0;
              const target = event.group_size;
              if (!target || got >= target) return `${got} ${got === 1 ? 'response' : 'responses'}`;
              return `${got} of ~${target} responded`;
            })()}
            {event.require_all_attendees && (
              <span className="ml-2 text-xs px-1.5 py-0.5 rounded bg-bg-muted">Everyone must attend</span>
            )}
          </p>
        </div>
      </div>

      {isNew && (
        <div className="rounded-md bg-success-bg text-success-fg p-4 text-sm">
          Event created. Share this link with the group:
        </div>
      )}

      <div className="rounded-md bg-bg-subtle p-3 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="text-xs text-fg-muted mb-0.5">Share with group</div>
          <div className="text-sm font-mono truncate">{shareUrl}</div>
        </div>
        <CopyButton text={shareUrl} />
      </div>

      <a
        href={`/e/${event.share_code}`}
        className="block rounded-md border border-accent bg-accent-bg p-3 text-sm text-accent-fg hover:bg-accent-bg/80"
      >
        <div className="font-medium">Take your first pass →</div>
        <div className="text-xs mt-0.5 opacity-80">
          Mark dates that don&apos;t work for you before the group weighs in.
        </div>
      </a>

      {ranked.length === 0 ? (
        <div className="text-center py-10 text-fg-muted">No candidate dates match the criteria.</div>
      ) : (
        <>
          <section>
            <div className="text-xs uppercase tracking-wider text-fg-muted mb-2">Top picks</div>
            <div className="space-y-2">
              {top3.map((c, i) => {
                const d = describeCandidate(c);
                return (
                  <div key={c.id} className={`rounded-lg p-4 ${i === 0 ? 'border-2 border-accent' : 'border border-border'}`}>
                    <div className="flex items-center justify-between gap-3 mb-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs text-fg-muted">#{i+1}</span>
                        <span className="font-medium">{d.primary}</span>
                        <span className="text-xs text-fg-muted">· {d.secondary}</span>
                        {c.isSpecial && c.label && (
                          <span className="text-xs text-fg-muted">· {c.label}</span>
                        )}
                      </div>
                      {i === 0 && (
                        <span className="text-xs px-2 py-0.5 rounded bg-accent-bg text-accent-fg font-medium">Recommended</span>
                      )}
                    </div>
                    <div className="flex gap-2 flex-wrap text-xs">
                      <Pill tone={c.available === (responses?.length ?? 0) ? 'success' : 'neutral'}>
                        {c.available}/{responses?.length ?? 0} available
                      </Pill>
                      {c.favorites > 0 && <Pill>{c.favorites} {c.favorites === 1 ? 'favorite' : 'favorites'}</Pill>}
                      {c.avgRank != null && <Pill>avg rank {c.avgRank.toFixed(1)}</Pill>}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          <section>
            <div className="text-xs uppercase tracking-wider text-fg-muted mb-2">Full ranking</div>
            <div className="text-sm">
              {ranked.map((c, i) => {
                const d = describeCandidate(c);
                return (
                  <div key={c.id} className="flex items-center gap-3 py-2 border-b border-border">
                    <span className="text-xs text-fg-subtle w-5">{i+1}</span>
                    <div className="flex-1 min-w-0">
                      <div className="truncate">{d.primary}</div>
                      {c.lengthMin && c.lengthMin < c.length && (
                        <div className="text-xs text-fg-subtle">{d.secondary}</div>
                      )}
                    </div>
                    {c.isSpecial && c.label && <span className="text-xs text-fg-subtle">{c.label}</span>}
                    <span className="text-xs text-fg-muted whitespace-nowrap">
                      {c.available}/{responses?.length ?? 0}
                      {c.avgRank != null && ` · ${c.avgRank.toFixed(1)}`}
                    </span>
                  </div>
                );
              })}
            </div>
          </section>
        </>
      )}

      {eliminatedCandidates.length > 0 && (
        <section>
          <div className="text-xs uppercase tracking-wider text-fg-muted mb-2">Ruled out</div>
          <div className="text-xs text-fg-subtle mb-2">
            Someone marked these as a hard no. Removed because &quot;everyone needs to be there&quot; is on.
          </div>
          <div className="space-y-1.5">
            {eliminatedCandidates.map(c => {
              const d = describeCandidate(c);
              const whoSaidNo = responsesWithPicks
                .filter(r => r.picks.some(p => p.candidate_id === c.id && p.decision === 'no'))
                .map(r => r.name);
              return (
                <div key={c.id} className="flex items-center gap-2 text-sm text-fg-muted">
                  <span className="line-through">{d.primary}</span>
                  <span className="text-xs">— {whoSaidNo.join(', ')}</span>
                </div>
              );
            })}
          </div>
        </section>
      )}

      <section>
        <div className="text-xs uppercase tracking-wider text-fg-muted mb-2">Responses</div>
        <div className="flex gap-1.5 flex-wrap">
          {(responses ?? []).map(r => <Pill key={r.id}>{r.name}</Pill>)}
          {event.group_size && Array.from({ length: Math.max(0, event.group_size - (responses?.length ?? 0)) }).map((_, i) => (
            <Pill key={`p${i}`}>waiting…</Pill>
          ))}
        </div>
      </section>

      <section className="pt-4 border-t border-border">
        <DeleteEventButton adminCode={event.admin_code} />
      </section>
    </div>
  );
}

function Pill({ children, tone = 'neutral' }: { children: React.ReactNode; tone?: 'neutral' | 'success' }) {
  const cls = tone === 'success' ? 'bg-success-bg text-success-fg' : 'bg-bg-muted text-fg-muted';
  return <span className={`inline-block px-2 py-0.5 rounded text-xs font-medium ${cls}`}>{children}</span>;
}
