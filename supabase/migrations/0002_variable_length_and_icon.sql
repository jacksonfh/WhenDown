-- Adds variable trip length (min/max) and event icon/color.
-- Run this after 0001_init.sql in the Supabase SQL editor.

-- event_length_max: the maximum length, defaults to event_length (so existing rows are unchanged in behavior).
alter table events
  add column event_length_max smallint;

update events set event_length_max = event_length where event_length_max is null;

alter table events
  alter column event_length_max set not null,
  add constraint event_length_max_range check (event_length_max between 1 and 30),
  add constraint event_length_max_gte_min check (event_length_max >= event_length);

-- Rename event_length to event_length_min semantically (keep the column name for backward compat;
-- we treat it as the min length going forward). If you want to rename, uncomment:
-- alter table events rename column event_length to event_length_min;

-- Icon: lucide-react icon name (e.g. 'mountain', 'dices'). Null = no icon.
alter table events
  add column icon_name text,
  add column icon_color text;  -- hex string e.g. '#EF4444'
