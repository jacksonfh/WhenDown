import { z } from 'zod';

export const DAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;

export const eventCreateSchema = z.object({
  title: z.string().min(1, 'Title is required').max(120),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid start date'),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid end date'),
  allowedStartDays: z.array(z.number().int().min(0).max(6)).min(1, 'Pick at least one start day'),
  eventLength: z.number().int().min(1).max(30),
  groupSize: z.number().int().min(2).max(50),
  specialBlocks: z.array(z.object({
    startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    length: z.number().int().min(1).max(30),
    label: z.string().max(80).optional(),
  })).default([]),
}).refine(d => d.endDate >= d.startDate, {
  message: 'End date must be on or after start date',
  path: ['endDate'],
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
  length: number;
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
  event_length: number;
  group_size: number;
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
