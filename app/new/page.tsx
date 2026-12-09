import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import NewEventForm from '@/components/NewEventForm';

export default async function NewEventPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/auth/login');

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-medium">New event</h1>
        <p className="text-sm text-fg-muted mt-1">
          The group will choose from dates that match these rules.
        </p>
      </div>
      <NewEventForm />
    </div>
  );
}
