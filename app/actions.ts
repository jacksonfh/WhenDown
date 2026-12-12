'use server';

import { createClient } from '@/lib/supabase/server';
import { generateAdminCode, generateShareCode, generateResponseToken } from '@/lib/codes';
import { eventCreateSchema, responseSubmitSchema } from '@/types';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  revalidatePath('/', 'layout');
  redirect('/');
}

export async function deleteEvent(formData: FormData) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/auth/login');

  const adminCode = formData.get('adminCode')?.toString();
  if (!adminCode) return { error: 'Missing admin code' };

  // Look up the event by admin code AND verify ownership before deleting.
  // RLS would also enforce this, but belt-and-suspenders.
  const { data: event } = await supabase
    .from('events')
    .select('id, creator_user_id')
    .eq('admin_code', adminCode)
    .single();

  if (!event) return { error: 'Event not found' };
  if (event.creator_user_id !== user.id) return { error: 'Not your event' };

  const { error } = await supabase
    .from('events')
    .delete()
    .eq('id', event.id);

  if (error) return { error: error.message };

  revalidatePath('/');
  redirect('/');
}

export async function createEvent(formData: FormData) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/auth/login');

  const allowedStartDays = formData.getAll('allowedStartDays').map(v => Number(v));
  const specialBlocksRaw = formData.get('specialBlocks')?.toString() ?? '[]';
  let specialBlocks: { startDate: string; length: number; label?: string }[] = [];
  try { specialBlocks = JSON.parse(specialBlocksRaw); } catch { /* ignore */ }

  const eventLengthMaxRaw = formData.get('eventLengthMax');
  const eventLength = Number(formData.get('eventLength'));
  const eventLengthMax = eventLengthMaxRaw ? Number(eventLengthMaxRaw) : eventLength;

  const groupSizeRaw = formData.get('groupSize');
  const groupSize = groupSizeRaw && groupSizeRaw.toString().trim() !== ''
    ? Number(groupSizeRaw)
    : null;

  const parsed = eventCreateSchema.safeParse({
    title: formData.get('title'),
    startDate: formData.get('startDate'),
    endDate: formData.get('endDate'),
    allowedStartDays,
    eventLength,
    eventLengthMax,
    groupSize,
    requireAllAttendees: formData.get('requireAllAttendees') === '1',
    iconName: formData.get('iconName')?.toString() || null,
    iconColor: formData.get('iconColor')?.toString() || null,
    specialBlocks,
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? 'Invalid form' };
  }

  const data = parsed.data;
  const shareCode = generateShareCode();
  const adminCode = generateAdminCode();

  const { data: event, error } = await supabase
    .from('events')
    .insert({
      creator_user_id: user.id,
      share_code: shareCode,
      admin_code: adminCode,
      title: data.title,
      start_date: data.startDate,
      end_date: data.endDate,
      allowed_start_days: data.allowedStartDays,
      event_length: data.eventLength,
      event_length_max: data.eventLengthMax,
      group_size: data.groupSize ?? null,
      require_all_attendees: data.requireAllAttendees,
      icon_name: data.iconName ?? null,
      icon_color: data.iconColor ?? null,
    })
    .select()
    .single();

  if (error || !event) {
    return { error: error?.message ?? 'Failed to create event' };
  }

  if (data.specialBlocks.length > 0) {
    const { error: sbErr } = await supabase
      .from('special_blocks')
      .insert(data.specialBlocks.map(sb => ({
        event_id: event.id,
        start_date: sb.startDate,
        length: sb.length,
        label: sb.label || null,
      })));
    if (sbErr) {
      console.error('Failed to insert special blocks:', sbErr);
    }
  }

  revalidatePath('/');
  redirect(`/admin/${adminCode}?new=1`);
}

export async function submitResponse(input: {
  shareCode: string;
  name: string;
  email?: string;
  picks: { candidateId: string; decision: 'yes' | 'no'; rank?: number }[];
}) {
  const supabase = await createClient();

  const { data: event } = await supabase
    .from('events')
    .select('id, group_size, closed_at')
    .eq('share_code', input.shareCode)
    .single();

  if (!event) return { error: 'Event not found' };
  if (event.closed_at) return { error: 'This event is closed' };

  const parsed = responseSubmitSchema.safeParse({
    eventId: event.id,
    name: input.name,
    email: input.email,
    picks: input.picks,
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? 'Invalid' };

  const wantsToken = !!input.email && input.email.length > 0;
  const responseToken = wantsToken ? generateResponseToken() : null;

  const { data: response, error } = await supabase
    .from('responses')
    .insert({
      event_id: event.id,
      name: parsed.data.name,
      email: input.email || null,
      response_token: responseToken,
    })
    .select()
    .single();

  if (error || !response) return { error: error?.message ?? 'Failed to save response' };

  if (parsed.data.picks.length > 0) {
    const { error: picksErr } = await supabase
      .from('response_picks')
      .insert(parsed.data.picks.map(p => ({
        response_id: response.id,
        candidate_id: p.candidateId,
        decision: p.decision,
        rank: p.rank ?? null,
      })));
    if (picksErr) {
      await supabase.from('responses').delete().eq('id', response.id);
      return { error: picksErr.message };
    }
  }

  revalidatePath(`/admin/${input.shareCode}`);
  return { success: true, responseToken };
}
