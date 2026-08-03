

do $$ begin
  create type announcement_scope as enum ('ORGANIZATION','DEPARTMENT','LOCATION');
exception when duplicate_object then null; end $$;

do $$ begin
  create type announcement_status as enum ('DRAFT','PUBLISHED','ARCHIVED');
exception when duplicate_object then null; end $$;

create table if not exists announcements (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id) on delete cascade,
  title text not null,
  body text not null,
  author_employee_id uuid references employees(id) on delete set null,
  visibility_scope announcement_scope not null default 'ORGANIZATION',
  department_id uuid references departments(id) on delete cascade,
  location_id uuid references locations(id) on delete cascade,
  is_pinned boolean not null default false,
  status announcement_status not null default 'DRAFT',
  published_at timestamptz,
  expires_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint announcement_scope_target check (
    (visibility_scope = 'ORGANIZATION' and department_id is null and location_id is null)
    or (visibility_scope = 'DEPARTMENT' and department_id is not null and location_id is null)
    or (visibility_scope = 'LOCATION' and location_id is not null and department_id is null)
  )
);

create index if not exists idx_announcements_org on announcements(organization_id);
create index if not exists idx_announcements_org_status on announcements(organization_id, status);
create index if not exists idx_announcements_department on announcements(department_id);
create index if not exists idx_announcements_location on announcements(location_id);

create index if not exists idx_announcements_feed_order
  on announcements(organization_id, is_pinned desc, published_at desc, created_at desc);

create or replace function current_employee_department_id(p_organization_id uuid)
returns uuid
language sql
security definer
set search_path = public
stable
as $$
  select e.department_id from employees e
  where e.organization_id = p_organization_id
    and e.user_id = auth.uid()
  limit 1;
$$;

create or replace function current_employee_location_id(p_organization_id uuid)
returns uuid
language sql
security definer
set search_path = public
stable
as $$
  select e.location_id from employees e
  where e.organization_id = p_organization_id
    and e.user_id = auth.uid()
  limit 1;
$$;

alter table announcements enable row level security;

drop policy if exists announcements_select on announcements;
create policy announcements_select on announcements for select
  using (
    has_org_role(organization_id, array['ADMIN','HR']::organization_role[])
    or (
      is_org_member(organization_id)
      and status = 'PUBLISHED'
      and (expires_at is null or expires_at > now())
      and (
        visibility_scope = 'ORGANIZATION'
        or (visibility_scope = 'DEPARTMENT' and department_id = current_employee_department_id(organization_id))
        or (visibility_scope = 'LOCATION' and location_id = current_employee_location_id(organization_id))
      )
    )
  );

drop policy if exists announcements_modify on announcements;
create policy announcements_modify on announcements for all
  using (has_org_role(organization_id, array['ADMIN','HR']::organization_role[]))
  with check (has_org_role(organization_id, array['ADMIN','HR']::organization_role[]));

drop trigger if exists trg_set_updated_at on announcements;
create trigger trg_set_updated_at before update on announcements
  for each row execute function set_updated_at();

drop policy if exists announcement_images_insert on storage.objects;
create policy announcement_images_insert on storage.objects for insert
  with check (
    bucket_id = 'HRMS'
    and (storage.foldername(name))[1] = 'organizations'
    and (storage.foldername(name))[3] = 'announcements'
    and has_org_role(((storage.foldername(name))[2])::uuid, array['ADMIN','HR']::organization_role[])
  );

drop policy if exists announcement_images_delete on storage.objects;
create policy announcement_images_delete on storage.objects for delete
  using (
    bucket_id = 'HRMS'
    and (storage.foldername(name))[1] = 'organizations'
    and (storage.foldername(name))[3] = 'announcements'
    and has_org_role(((storage.foldername(name))[2])::uuid, array['ADMIN','HR']::organization_role[])
  );
