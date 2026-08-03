

alter table organizations
  add column if not exists getting_started_dismissed_at timestamptz;
