

do $$ begin
  create type invitation_status as enum ('PENDING','ACCEPTED','EXPIRED','REVOKED');
exception when duplicate_object then null; end $$;

create table if not exists invitations (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id) on delete cascade,
  employee_id uuid not null references employees(id) on delete cascade,
  email text not null,
  intended_role organization_role not null,
  token text not null unique default encode(gen_random_bytes(32), 'hex'),
  status invitation_status not null default 'PENDING',
  expires_at timestamptz not null,
  accepted_at timestamptz,
  revoked_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_invitations_org on invitations(organization_id);
create index if not exists idx_invitations_token on invitations(token);
create index if not exists idx_invitations_employee on invitations(employee_id);

create index if not exists idx_invitations_email_status on invitations(email, status);

alter table invitations enable row level security;

drop policy if exists invitations_all on invitations;
create policy invitations_all on invitations for all
  using (has_org_role(organization_id, array['ADMIN','HR']::organization_role[]))
  with check (has_org_role(organization_id, array['ADMIN','HR']::organization_role[]));

drop trigger if exists trg_set_updated_at on invitations;
create trigger trg_set_updated_at before update on invitations
  for each row execute function set_updated_at();
