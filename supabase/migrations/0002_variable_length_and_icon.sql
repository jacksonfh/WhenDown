-- Adds variable trip length (min/max) and event icon/color.
-- Safe to re-run — uses IF NOT EXISTS and DO blocks to skip already-applied parts.

alter table events
  add column if not exists event_length_max smallint;

update events set event_length_max = event_length where event_length_max is null;

do $$ begin
  alter table events alter column event_length_max set not null;
exception when others then null;
end $$;

do $$ begin
  alter table events add constraint event_length_max_range
    check (event_length_max between 1 and 30);
exception when duplicate_object then null;
end $$;

do $$ begin
  alter table events add constraint event_length_max_gte_min
    check (event_length_max >= event_length);
exception when duplicate_object then null;
end $$;

-- Icon: lucide-react icon name (e.g. 'mountain', 'dices'). Null = no icon.
alter table events
  add column if not exists icon_name text,
  add column if not exists icon_color text;  -- hex string e.g. '#EF4444'
