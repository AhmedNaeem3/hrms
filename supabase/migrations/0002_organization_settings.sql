

create table if not exists departments (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id) on delete cascade,
  name text not null,
  code text,
  description text,
  department_head_employee_id uuid,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists job_titles (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id) on delete cascade,
  name text not null,
  description text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists locations (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id) on delete cascade,
  name text not null,
  address text,
  city text,
  country_code text,
  timezone text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_departments_org on departments(organization_id);
create index if not exists idx_job_titles_org on job_titles(organization_id);
create index if not exists idx_locations_org on locations(organization_id);

alter table departments enable row level security;
alter table job_titles enable row level security;
alter table locations enable row level security;

drop policy if exists departments_select on departments;
create policy departments_select on departments for select
  using (is_org_member(organization_id));
drop policy if exists departments_modify on departments;
create policy departments_modify on departments for all
  using (has_org_role(organization_id, array['ADMIN','HR']::organization_role[]))
  with check (has_org_role(organization_id, array['ADMIN','HR']::organization_role[]));

drop policy if exists job_titles_select on job_titles;
create policy job_titles_select on job_titles for select
  using (is_org_member(organization_id));
drop policy if exists job_titles_modify on job_titles;
create policy job_titles_modify on job_titles for all
  using (has_org_role(organization_id, array['ADMIN','HR']::organization_role[]))
  with check (has_org_role(organization_id, array['ADMIN','HR']::organization_role[]));

drop policy if exists locations_select on locations;
create policy locations_select on locations for select
  using (is_org_member(organization_id));
drop policy if exists locations_modify on locations;
create policy locations_modify on locations for all
  using (has_org_role(organization_id, array['ADMIN','HR']::organization_role[]))
  with check (has_org_role(organization_id, array['ADMIN','HR']::organization_role[]));

do $$
declare
  t text;
begin
  for t in
    select unnest(array['departments','job_titles','locations'])
  loop
    execute format(
      'drop trigger if exists trg_set_updated_at on %I; create trigger trg_set_updated_at before update on %I for each row execute function set_updated_at();',
      t, t
    );
  end loop;
end $$;

drop policy if exists org_update on organizations;
create policy org_update on organizations for update
  using (has_org_role(id, array['ADMIN','HR']::organization_role[]))
  with check (has_org_role(id, array['ADMIN','HR']::organization_role[]));

insert into storage.buckets (id, name, public)
values ('HRMS', 'HRMS', true)
on conflict (id) do update set public = true;

drop policy if exists hrms_bucket_select on storage.objects;
create policy hrms_bucket_select on storage.objects for select
  using (bucket_id = 'HRMS');

drop policy if exists organization_logos_insert on storage.objects;
create policy organization_logos_insert on storage.objects for insert
  with check (
    bucket_id = 'HRMS'
    and (storage.foldername(name))[1] = 'organizations'
    and (storage.foldername(name))[3] = 'logo'
    and has_org_role(((storage.foldername(name))[2])::uuid, array['ADMIN','HR']::organization_role[])
  );

drop policy if exists organization_logos_update on storage.objects;
create policy organization_logos_update on storage.objects for update
  using (
    bucket_id = 'HRMS'
    and (storage.foldername(name))[1] = 'organizations'
    and (storage.foldername(name))[3] = 'logo'
    and has_org_role(((storage.foldername(name))[2])::uuid, array['ADMIN','HR']::organization_role[])
  );

drop policy if exists organization_logos_delete on storage.objects;
create policy organization_logos_delete on storage.objects for delete
  using (
    bucket_id = 'HRMS'
    and (storage.foldername(name))[1] = 'organizations'
    and (storage.foldername(name))[3] = 'logo'
    and has_org_role(((storage.foldername(name))[2])::uuid, array['ADMIN','HR']::organization_role[])
  );
