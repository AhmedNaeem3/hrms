

create extension if not exists "pgcrypto";

do $$ begin
  create type organization_role as enum ('ADMIN','HR','MANAGER','EMPLOYEE');
exception when duplicate_object then null; end $$;

do $$ begin
  create type membership_status as enum ('ACTIVE','INACTIVE');
exception when duplicate_object then null; end $$;

create table if not exists organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  logo_path text,
  email text,
  phone text,
  website text,
  country_code text,
  timezone text not null default 'UTC',
  working_days smallint[] not null default '{1,2,3,4,5}',
  default_start_time time,
  default_end_time time,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists user_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  avatar_path text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists organization_memberships (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role organization_role not null,
  status membership_status not null default 'ACTIVE',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, user_id)
);

create table if not exists audit_logs (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id) on delete cascade,
  actor_user_id uuid references auth.users(id) on delete set null,
  action text not null,
  entity_type text not null,
  entity_id uuid,
  before_values jsonb,
  after_values jsonb,
  ip_address text,
  user_agent text,
  created_at timestamptz not null default now()
);

create index if not exists idx_org_memberships_org on organization_memberships(organization_id);
create index if not exists idx_org_memberships_user on organization_memberships(user_id);
create index if not exists idx_audit_logs_org_time on audit_logs(organization_id, created_at);

create or replace function is_org_member(p_organization_id uuid)
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1 from organization_memberships m
    where m.organization_id = p_organization_id
      and m.user_id = auth.uid()
      and m.status = 'ACTIVE'
  );
$$;

create or replace function has_org_role(p_organization_id uuid, allowed_roles organization_role[])
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1 from organization_memberships m
    where m.organization_id = p_organization_id
      and m.user_id = auth.uid()
      and m.status = 'ACTIVE'
      and m.role = any(allowed_roles)
  );
$$;

alter table organizations enable row level security;
alter table user_profiles enable row level security;
alter table organization_memberships enable row level security;
alter table audit_logs enable row level security;

drop policy if exists org_select on organizations;
create policy org_select on organizations for select
  using (is_org_member(id));

drop policy if exists org_update on organizations;
create policy org_update on organizations for update
  using (has_org_role(id, array['ADMIN']::organization_role[]));

drop policy if exists user_profiles_self on user_profiles;
create policy user_profiles_self on user_profiles for all
  using (id = auth.uid())
  with check (id = auth.uid());

drop policy if exists memberships_select on organization_memberships;
create policy memberships_select on organization_memberships for select
  using (is_org_member(organization_id));

drop policy if exists memberships_modify on organization_memberships;
create policy memberships_modify on organization_memberships for all
  using (has_org_role(organization_id, array['ADMIN','HR']::organization_role[]))
  with check (has_org_role(organization_id, array['ADMIN','HR']::organization_role[]));

drop policy if exists audit_logs_select on audit_logs;
create policy audit_logs_select on audit_logs for select
  using (has_org_role(organization_id, array['ADMIN','HR']::organization_role[]));

drop policy if exists audit_logs_insert on audit_logs;
create policy audit_logs_insert on audit_logs for insert
  with check (is_org_member(organization_id));

create or replace function set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

do $$
declare
  t text;
begin
  for t in
    select unnest(array['organizations','user_profiles','organization_memberships'])
  loop
    execute format(
      'drop trigger if exists trg_set_updated_at on %I; create trigger trg_set_updated_at before update on %I for each row execute function set_updated_at();',
      t, t
    );
  end loop;
end $$;
