import { notFound } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import RespondentFlow from '@/components/RespondentFlow';
import type { EventRow, SpecialBlockRow } from '@/types';

export default async function RespondentPage({
  params,
}: {
  params: Promise<{ shareCode: string }>;
}) {
  const { shareCode } = await params;
  const supabase = await createClient();

  const { data: event } = await supabase
    .from('events')
    .select('*')
    .eq('share_code', shareCode)
    .single<EventRow>();

  if (!event) notFound();

  const { data: specials } = await supabase
    .from('special_blocks')
    .select('*')
    .eq('event_id', event.id);

  // Load prior responses to support "everyone needs to be there" filtering
  // and the conversational header text.
  const { data: responses } = await supabase
    .from('responses')
    .select('id, name')
    .eq('event_id', event.id);

  const responseIds = (responses ?? []).map(r => r.id);
  const { data: hardNoPicks } = responseIds.length > 0
    ? await supabase
        .from('response_picks')
        .select('response_id, candidate_id')
        .in('response_id', responseIds)
        .eq('decision', 'no')
    : { data: [] };

  // Group hard-no picks by candidate_id → list of respondent names
  const nameById = new Map((responses ?? []).map(r => [r.id, r.name]));
  const hardNosByCandidate = new Map<string, string[]>();
  for (const p of hardNoPicks ?? []) {
    const name = nameById.get(p.response_id) ?? 'Someone';
    const existing = hardNosByCandidate.get(p.candidate_id) ?? [];
    existing.push(name);
    hardNosByCandidate.set(p.candidate_id, existing);
  }

  const priorResponseCount = responses?.length ?? 0;
  const priorResponders = (responses ?? []).map(r => r.name);

  return (
    <RespondentFlow
      event={event}
      specials={(specials ?? []) as SpecialBlockRow[]}
      shareCode={shareCode}
      priorResponseCount={priorResponseCount}
      priorResponders={priorResponders}
      hardNosByCandidate={Object.fromEntries(hardNosByCandidate)}
    />
  );
}
