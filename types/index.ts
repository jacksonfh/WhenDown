import { z } from 'zod';

export const DAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;

// Curated icon set (lucide-react names). Keep this list in sync with the picker UI.
export const ICON_OPTIONS = [
  'dices', 'mountain', 'waves', 'palmtree', 'tent', 'plane', 'ship', 'car',
  'bike', 'wine', 'beer', 'cake', 'pizza', 'gift', 'party-popper', 'music',
  'gamepad-2', 'film', 'dumbbell', 'trophy', 'heart', 'sparkles', 'snowflake', 'flame',
] as const;
export type IconName = typeof ICON_OPTIONS[number];

export const COLOR_OPTIONS = [
  '#64748B', // slate
  '#EF4444', // red
  '#F97316', // orange
  '#F59E0B', // amber
  '#10B981', // green
  '#14B8A6', // teal
  '#3B82F6', // blue
  '#8B5CF6', // violet
] as const;
export type IconColor = typeof COLOR_OPTIONS[number];

export const eventCreateSchema = z.object({
  title: z.string().min(1, 'Title is required').max(120),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid start date'),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid end date'),
  allowedStartDays: z.array(z.number().int().min(0).max(6)).min(1, 'Pick at least one start day'),
  eventLength: z.number().int().min(1).max(30),
  eventLengthMax: z.number().int().min(1).max(30),
  groupSize: z.number().int().min(2).max(50).nullable().optional(),
  requireAllAttendees: z.boolean().default(false),
  iconName: z.string().optional().nullable(),
  iconColor: z.string().optional().nullable(),
  specialBlocks: z.array(z.object({
    startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    length: z.number().int().min(1).max(30),
    label: z.string().max(80).optional(),
  })).default([]),
}).refine(d => d.endDate >= d.startDate, {
  message: 'End date must be on or after start date',
  path: ['endDate'],
}).refine(d => d.eventLengthMax >= d.eventLength, {
  message: 'Max length must be at least the min length',
  path: ['eventLengthMax'],
});
export type EventCreate = z.infer<typeof eventCreateSchema>;

export const responseSubmitSchema = z.object({
  eventId: z.string().uuid(),
  name: z.string().trim().min(1, 'Name is required').max(60),
  email: z.string().email().optional().or(z.literal('')),
  picks: z.array(z.object({
    candidateId: z.string(),
    decision: z.enum(['yes', 'no']),
    rank: z.number().int().min(1).max(50).optional(),
  })),
}).refine(d => d.picks.some(p => p.decision === 'yes' && p.rank === 1), {
  message: 'Pick a favorite (rank 1)',
  path: ['picks'],
});
export type ResponseSubmit = z.infer<typeof responseSubmitSchema>;

export type Candidate = {
  id: string;
  start: Date;
  length: number;        // the max length (used for calendar block visualization)
  lengthMin?: number;    // only set when the trip has a flexible length (min < max)
  isSpecial: boolean;
  label?: string;
};

export type ScoredCandidate = Candidate & {
  available: number;
  favorites: number;
  avgRank: number | null;
};

export type EventRow = {
  id: string;
  creator_user_id: string;
  share_code: string;
  admin_code: string;
  title: string;
  start_date: string;
  end_date: string;
  allowed_start_days: number[];
  event_length: number;         // min length
  event_length_max: number;     // max length (= event_length when fixed)
  group_size: number | null;    // null = creator left it blank
  require_all_attendees: boolean;
  icon_name: string | null;
  icon_color: string | null;
  closed_at: string | null;
  created_at: string;
  updated_at: string;
};

export type SpecialBlockRow = {
  id: string;
  event_id: string;
  start_date: string;
  length: number;
  label: string | null;
};

export type ResponseRow = {
  id: string;
  event_id: string;
  name: string;
  email: string | null;
  response_token: string | null;
  created_at: string;
  updated_at: string;
};

export type ResponsePickRow = {
  response_id: string;
  candidate_id: string;
  decision: 'yes' | 'no';
  rank: number | null;
};
