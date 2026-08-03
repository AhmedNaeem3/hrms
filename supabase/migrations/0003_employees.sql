

do $$ begin
  create type employment_type as enum ('FULL_TIME','PART_TIME','CONTRACT','INTERN','TEMPORARY');
exception when duplicate_object then null; end $$;

do $$ begin
  create type employment_status as enum ('INVITED','ONBOARDING','ACTIVE','INACTIVE','TERMINATED');
exception when duplicate_object then null; end $$;

create table if not exists employees (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id) on delete cascade,
  user_id uuid references auth.users(id) on delete set null,
  employee_number text not null,
  first_name text not null,
  last_name text not null,
  preferred_name text,
  avatar_path text,
  work_email text not null,
  work_phone text,
  personal_email text,
  personal_phone text,
  date_of_birth date,
  address_line_1 text,
  address_line_2 text,
  city text,
  region text,
  postal_code text,
  country_code text,
  emergency_contact_name text,
  emergency_contact_relationship text,
  emergency_contact_phone text,
  department_id uuid references departments(id) on delete set null,
  job_title_id uuid references job_titles(id) on delete set null,
  manager_employee_id uuid references employees(id) on delete set null,
  location_id uuid references locations(id) on delete set null,
  employment_type employment_type not null,
  employment_status employment_status not null default 'INVITED',
  join_date date not null,
  probation_end_date date,
  termination_date date,
  salary numeric,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  unique (organization_id, employee_number),
  unique (organization_id, work_email)
);

do $$ begin
  alter table departments
    add constraint departments_head_fk
    foreign key (department_head_employee_id) references employees(id) on delete set null;
exception when duplicate_object then null; end $$;

create index if not exists idx_employees_org on employees(organization_id);
create index if not exists idx_employees_work_email on employees(work_email);
create index if not exists idx_employees_number on employees(employee_number);
create index if not exists idx_employees_department on employees(department_id);
create index if not exists idx_employees_manager on employees(manager_employee_id);
create index if not exists idx_employees_status on employees(employment_status);

create or replace function is_employee_self(p_employee_id uuid)
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1 from employees e
    where e.id = p_employee_id
      and e.user_id = auth.uid()
  );
$$;

create or replace function is_employee_manager(p_employee_id uuid)
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1 from employees target
    join employees mgr on mgr.id = target.manager_employee_id
    where target.id = p_employee_id
      and mgr.user_id = auth.uid()
  );
$$;

create or replace function current_employee_id(p_organization_id uuid)
returns uuid
language sql
security definer
set search_path = public
stable
as $$
  select e.id from employees e
  where e.organization_id = p_organization_id
    and e.user_id = auth.uid()
  limit 1;
$$;

alter table employees enable row level security;

drop policy if exists employees_select on employees;
create policy employees_select on employees for select
  using (is_org_member(organization_id));

drop policy if exists employees_insert on employees;
create policy employees_insert on employees for insert
  with check (has_org_role(organization_id, array['ADMIN','HR']::organization_role[]));

drop policy if exists employees_update on employees;
create policy employees_update on employees for update
  using (
    has_org_role(organization_id, array['ADMIN','HR']::organization_role[])
    or user_id = auth.uid()
  )
  with check (
    has_org_role(organization_id, array['ADMIN','HR']::organization_role[])
    or user_id = auth.uid()
  );

drop policy if exists employees_delete on employees;
create policy employees_delete on employees for delete
  using (has_org_role(organization_id, array['ADMIN']::organization_role[]));

drop trigger if exists trg_set_updated_at on employees;
create trigger trg_set_updated_at before update on employees
  for each row execute function set_updated_at();

drop policy if exists employee_avatars_insert on storage.objects;
create policy employee_avatars_insert on storage.objects for insert
  with check (
    bucket_id = 'HRMS'
    and (storage.foldername(name))[1] = 'organizations'
    and (storage.foldername(name))[3] = 'employees'
    and (
      has_org_role(((storage.foldername(name))[2])::uuid, array['ADMIN','HR']::organization_role[])
      or is_employee_self(((storage.foldername(name))[4])::uuid)
    )
  );

drop policy if exists employee_avatars_update on storage.objects;
create policy employee_avatars_update on storage.objects for update
  using (
    bucket_id = 'HRMS'
    and (storage.foldername(name))[1] = 'organizations'
    and (storage.foldername(name))[3] = 'employees'
    and (
      has_org_role(((storage.foldername(name))[2])::uuid, array['ADMIN','HR']::organization_role[])
      or is_employee_self(((storage.foldername(name))[4])::uuid)
    )
  );

drop policy if exists employee_avatars_delete on storage.objects;
create policy employee_avatars_delete on storage.objects for delete
  using (
    bucket_id = 'HRMS'
    and (storage.foldername(name))[1] = 'organizations'
    and (storage.foldername(name))[3] = 'employees'
    and (
      has_org_role(((storage.foldername(name))[2])::uuid, array['ADMIN','HR']::organization_role[])
      or is_employee_self(((storage.foldername(name))[4])::uuid)
    )
  );
