-- WhenDown initial schema
-- Run this in the Supabase SQL editor, or via `supabase db push` if you've linked the CLI.

create table events (
  id              uuid primary key default gen_random_uuid(),
  creator_user_id uuid not null references auth.users(id) on delete cascade,
  share_code      text not null unique,
  admin_code      text not null unique,
  title           text not null,
  start_date      date not null,
  end_date        date not null,
  allowed_start_days  smallint[] not null,
  event_length    smallint not null check (event_length between 1 and 30),
  group_size      smallint not null check (group_size between 2 and 50),
  closed_at       timestamptz,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  check (end_date >= start_date)
);
create index events_creator_idx on events(creator_user_id);
create index events_share_code_idx on events(share_code);
create index events_admin_code_idx on events(admin_code);

create table special_blocks (
  id          uuid primary key default gen_random_uuid(),
  event_id    uuid not null references events(id) on delete cascade,
  start_date  date not null,
  length      smallint not null check (length between 1 and 30),
  label       text
);
create index special_blocks_event_idx on special_blocks(event_id);

create table responses (
  id              uuid primary key default gen_random_uuid(),
  event_id        uuid not null references events(id) on delete cascade,
  name            text not null,
  email           text,
  response_token  text unique,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
create index responses_event_idx on responses(event_id);
create index responses_email_idx on responses(email);
create index responses_token_idx on responses(response_token);

create table response_picks (
  response_id   uuid not null references responses(id) on delete cascade,
  candidate_id  text not null,
  decision      text not null check (decision in ('yes', 'no')),
  rank          smallint,
  primary key (response_id, candidate_id)
);
create index response_picks_response_idx on response_picks(response_id);

create or replace function set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger events_set_updated_at before update on events
  for each row execute function set_updated_at();
create trigger responses_set_updated_at before update on responses
  for each row execute function set_updated_at();

-- Row Level Security
alter table events enable row level security;
alter table special_blocks enable row level security;
alter table responses enable row level security;
alter table response_picks enable row level security;

create policy "creators manage own events" on events
  for all using (auth.uid() = creator_user_id)
  with check (auth.uid() = creator_user_id);

create policy "anyone can read events by code" on events
  for select using (true);

create policy "creators manage own special blocks" on special_blocks
  for all using (
    exists (select 1 from events where events.id = special_blocks.event_id and events.creator_user_id = auth.uid())
  )
  with check (
    exists (select 1 from events where events.id = special_blocks.event_id and events.creator_user_id = auth.uid())
  );

create policy "anyone can read special blocks" on special_blocks
  for select using (true);

create policy "anyone can insert responses" on responses
  for insert with check (true);

create policy "anyone can read responses" on responses
  for select using (true);

create policy "no direct response updates" on responses
  for update using (false);

create policy "creators delete responses on own events" on responses
  for delete using (
    exists (select 1 from events where events.id = responses.event_id and events.creator_user_id = auth.uid())
  );

create policy "anyone can insert picks" on response_picks
  for insert with check (true);

create policy "anyone can read picks" on response_picks
  for select using (true);

create policy "no direct pick updates" on response_picks
  for update using (false);

create policy "creators delete picks on own events" on response_picks
  for delete using (
    exists (
      select 1 from responses r
      join events e on e.id = r.event_id
      where r.id = response_picks.response_id and e.creator_user_id = auth.uid()
    )
  );
