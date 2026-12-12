-- Make group_size optional. Any non-null value remains in [2, 50].
-- Run this after 0001 and 0002.

alter table events
  alter column group_size drop not null;

-- The original inline check constraint gets an auto-generated name, usually
-- 'events_group_size_check'. 'if exists' makes this safe if the name differs.
alter table events
  drop constraint if exists events_group_size_check;

alter table events
  add constraint events_group_size_check
  check (group_size is null or group_size between 2 and 50);
