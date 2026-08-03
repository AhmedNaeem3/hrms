

do $$ begin
  create type setup_invitation_status as enum ('PENDING','USED','EXPIRED','REVOKED');
exception when duplicate_object then null; end $$;

create table if not exists setup_invitations (
  id uuid primary key default gen_random_uuid(),
  token text not null unique default encode(gen_random_bytes(32), 'hex'),
  organization_name_hint text,
  email_hint text,
  status setup_invitation_status not null default 'PENDING',
  expires_at timestamptz not null,
  used_at timestamptz,
  used_by_organization_id uuid references organizations(id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists idx_setup_invitations_token on setup_invitations(token);

alter table setup_invitations enable row level security;

