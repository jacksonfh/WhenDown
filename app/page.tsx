import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import EventIcon from '@/components/EventIcon';
import type { EventRow } from '@/types';

export default async function HomePage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return (
      <div className="space-y-8">
        <section className="space-y-3">
          <h1 className="text-2xl font-medium">Find a date that works.</h1>
          <p className="text-fg-muted">
            Set the rules, share a link, see what the group prefers.
            No accounts needed for respondents.
          </p>
          <div className="flex gap-2 pt-2">
            <Link
              href="/auth/login"
              className="inline-flex items-center px-4 py-2 rounded-md bg-fg text-bg text-sm font-medium hover:opacity-90"
            >
              Sign in to create an event
            </Link>
          </div>
        </section>

        <section className="space-y-3 pt-6 border-t border-border">
          <h2 className="text-base font-medium">How it works</h2>
          <ol className="space-y-2 text-sm text-fg-muted list-decimal list-inside">
            <li>Sign in with your email — we&apos;ll send a magic link.</li>
            <li>Set the date range, allowed start days, length of the event, group size.</li>
            <li>Share the link. People mark availability and pick a favorite.</li>
            <li>See the date that works for the most people.</li>
          </ol>
        </section>
      </div>
    );
  }

  const { data: events } = await supabase
    .from('events')
    .select('*')
    .eq('creator_user_id', user.id)
    .order('created_at', { ascending: false });

  const list = (events ?? []) as EventRow[];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-medium">Your events</h1>
        <Link
          href="/new"
          className="inline-flex items-center px-3 py-1.5 rounded-md bg-fg text-bg text-sm font-medium hover:opacity-90"
        >
          + New event
        </Link>
      </div>

      {list.length === 0 ? (
        <div className="rounded-lg border border-border p-8 text-center text-fg-muted">
          <p className="mb-3">No events yet.</p>
          <Link href="/new" className="text-accent-fg hover:underline">Create your first one →</Link>
        </div>
      ) : (
        <div className="space-y-2">
          {list.map(e => (
            <Link
              key={e.id}
              href={`/admin/${e.admin_code}`}
              className="flex items-center gap-3 rounded-md border border-border p-4 hover:bg-bg-subtle"
            >
              {e.icon_name && (
                <div className="w-10 h-10 rounded-md bg-bg-subtle flex items-center justify-center shrink-0">
                  <EventIcon name={e.icon_name} color={e.icon_color} size={20} />
                </div>
              )}
              <div className="flex-1 min-w-0">
                <div className="font-medium truncate">{e.title}</div>
                <div className="text-sm text-fg-muted mt-1">
                  {e.start_date} → {e.end_date} · group of {e.group_size}
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
