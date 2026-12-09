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

  return (
    <RespondentFlow
      event={event}
      specials={(specials ?? []) as SpecialBlockRow[]}
      shareCode={shareCode}
    />
  );
}
