-- When true, a single hard-no vote removes the date from everyone else's options.
-- Default false preserves existing soft-ranking behavior for all old events.

alter table events
  add column if not exists require_all_attendees boolean not null default false;
