-- =====================================================================
-- Core HR Management Solution — Database Schema + RLS
-- Target: Supabase (PostgreSQL)
-- Paste this whole file into the Supabase SQL Editor and run it.
-- Safe to re-run: uses IF NOT EXISTS / DROP ... IF EXISTS guards.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 0. Extensions
-- ---------------------------------------------------------------------
create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------
-- 1. Enums
-- ---------------------------------------------------------------------
do $$ begin
  create type organization_role as enum ('ADMIN','HR','MANAGER','EMPLOYEE');
exception when duplicate_object then null; end $$;

do $$ begin
  create type membership_status as enum ('ACTIVE','INACTIVE');
exception when duplicate_object then null; end $$;

do $$ begin
  create type employment_type as enum ('FULL_TIME','PART_TIME','CONTRACT','INTERN','TEMPORARY');
exception when duplicate_object then null; end $$;

do $$ begin
  create type employment_status as enum ('INVITED','ONBOARDING','ACTIVE','INACTIVE','TERMINATED');
exception when duplicate_object then null; end $$;

do $$ begin
  create type leave_request_status as enum ('PENDING','APPROVED','REJECTED','CANCELLED');
exception when duplicate_object then null; end $$;

do $$ begin
  create type attendance_status as enum ('OPEN','COMPLETED','MANUALLY_ADJUSTED','MISSING_CLOCK_OUT');
exception when duplicate_object then null; end $$;

do $$ begin
  create type attendance_source as enum ('WEB','ADMIN_ENTRY');
exception when duplicate_object then null; end $$;

do $$ begin
  create type onboarding_task_status as enum ('TODO','IN_PROGRESS','COMPLETED','SKIPPED');
exception when duplicate_object then null; end $$;

do $$ begin
  create type onboarding_assignee_type as enum ('EMPLOYEE','MANAGER','HR');
exception when duplicate_object then null; end $$;

do $$ begin
  create type document_category as enum ('IDENTIFICATION','CONTRACT','CERTIFICATE','POLICY','OTHER');
exception when duplicate_object then null; end $$;

do $$ begin
  create type invitation_status as enum ('PENDING','ACCEPTED','EXPIRED','REVOKED');
exception when duplicate_object then null; end $$;

-- ---------------------------------------------------------------------
-- 2. Core Tables
-- ---------------------------------------------------------------------

-- 2.1 organizations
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

-- 2.2 user_profiles (1:1 with auth.users)
create table if not exists user_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  avatar_path text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2.3 organization_memberships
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

-- 2.4 departments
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

-- 2.5 job_titles
create table if not exists job_titles (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id) on delete cascade,
  name text not null,
  description text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2.6 locations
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

-- 2.7 employees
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

-- add FK from departments.department_head_employee_id now that employees exists
do $$ begin
  alter table departments
    add constraint departments_head_fk
    foreign key (department_head_employee_id) references employees(id) on delete set null;
exception when duplicate_object then null; end $$;

-- 2.8 invitations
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

-- 2.9 leave_types
create table if not exists leave_types (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id) on delete cascade,
  name text not null,
  description text,
  color text,
  default_annual_allowance numeric not null default 0,
  is_paid boolean not null default true,
  requires_approval boolean not null default true,
  allow_negative_balance boolean not null default false,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2.10 leave_balances
create table if not exists leave_balances (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id) on delete cascade,
  employee_id uuid not null references employees(id) on delete cascade,
  leave_type_id uuid not null references leave_types(id) on delete cascade,
  year int not null,
  allocated_days numeric not null default 0,
  used_days numeric not null default 0,
  pending_days numeric not null default 0,
  adjustment_days numeric not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (employee_id, leave_type_id, year)
);

-- 2.11 leave_requests
create table if not exists leave_requests (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id) on delete cascade,
  employee_id uuid not null references employees(id) on delete cascade,
  leave_type_id uuid not null references leave_types(id) on delete restrict,
  start_date date not null,
  end_date date not null,
  requested_days numeric not null,
  reason text,
  status leave_request_status not null default 'PENDING',
  approver_employee_id uuid references employees(id) on delete set null,
  approver_comment text,
  requested_at timestamptz not null default now(),
  decided_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint leave_dates_valid check (end_date >= start_date)
);

-- 2.12 attendance_entries
create table if not exists attendance_entries (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id) on delete cascade,
  employee_id uuid not null references employees(id) on delete cascade,
  attendance_date date not null,
  clock_in_at timestamptz,
  clock_out_at timestamptz,
  total_minutes int,
  status attendance_status not null default 'OPEN',
  source attendance_source not null default 'WEB',
  notes text,
  edited_by uuid references employees(id) on delete set null,
  edit_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint attendance_clockout_after_clockin
    check (clock_out_at is null or clock_in_at is null or clock_out_at > clock_in_at)
);

-- 2.13 onboarding_templates
create table if not exists onboarding_templates (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id) on delete cascade,
  name text not null,
  description text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2.14 onboarding_template_tasks
create table if not exists onboarding_template_tasks (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id) on delete cascade,
  template_id uuid not null references onboarding_templates(id) on delete cascade,
  title text not null,
  description text,
  due_day_offset int not null default 0,
  default_assignee_type onboarding_assignee_type not null,
  is_required boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2.15 employee_onboarding_tasks
create table if not exists employee_onboarding_tasks (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id) on delete cascade,
  employee_id uuid not null references employees(id) on delete cascade,
  title text not null,
  description text,
  assignee_type onboarding_assignee_type not null,
  assignee_employee_id uuid references employees(id) on delete set null,
  due_date date,
  status onboarding_task_status not null default 'TODO',
  completed_at timestamptz,
  completed_by uuid references employees(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2.16 employee_documents
create table if not exists employee_documents (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id) on delete cascade,
  employee_id uuid not null references employees(id) on delete cascade,
  category document_category not null default 'OTHER',
  original_filename text not null,
  storage_path text not null,
  mime_type text not null,
  file_size bigint not null,
  uploaded_by uuid references employees(id) on delete set null,
  uploaded_at timestamptz not null default now(),
  description text,
  constraint file_size_non_negative check (file_size >= 0)
);

-- 2.17 audit_logs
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

-- ---------------------------------------------------------------------
-- 3. Indexes
-- ---------------------------------------------------------------------
create index if not exists idx_org_memberships_org on organization_memberships(organization_id);
create index if not exists idx_departments_org on departments(organization_id);
create index if not exists idx_job_titles_org on job_titles(organization_id);
create index if not exists idx_locations_org on locations(organization_id);

create index if not exists idx_employees_org on employees(organization_id);
create index if not exists idx_employees_work_email on employees(work_email);
create index if not exists idx_employees_number on employees(employee_number);
create index if not exists idx_employees_department on employees(department_id);
create index if not exists idx_employees_manager on employees(manager_employee_id);
create index if not exists idx_employees_status on employees(employment_status);

create index if not exists idx_invitations_org on invitations(organization_id);
create index if not exists idx_invitations_token on invitations(token);

create index if not exists idx_leave_types_org on leave_types(organization_id);
create index if not exists idx_leave_balances_org on leave_balances(organization_id);
create index if not exists idx_leave_balances_employee on leave_balances(employee_id);

create index if not exists idx_leave_requests_org on leave_requests(organization_id);
create index if not exists idx_leave_requests_status on leave_requests(status);
create index if not exists idx_leave_requests_employee_dates on leave_requests(employee_id, start_date, end_date);

create index if not exists idx_attendance_org on attendance_entries(organization_id);
create index if not exists idx_attendance_employee_date on attendance_entries(employee_id, attendance_date);

create index if not exists idx_onboarding_templates_org on onboarding_templates(organization_id);
create index if not exists idx_onboarding_template_tasks_template on onboarding_template_tasks(template_id);
create index if not exists idx_employee_onboarding_tasks_org on employee_onboarding_tasks(organization_id);
create index if not exists idx_employee_onboarding_tasks_assignee_status
  on employee_onboarding_tasks(assignee_employee_id, status);

create index if not exists idx_employee_documents_org on employee_documents(organization_id);
create index if not exists idx_employee_documents_employee on employee_documents(employee_id);

create index if not exists idx_audit_logs_org_time on audit_logs(organization_id, created_at);

-- one-open-attendance-entry-per-employee guard
create unique index if not exists uq_attendance_one_open_per_employee
  on attendance_entries(employee_id)
  where status = 'OPEN';

-- ---------------------------------------------------------------------
-- 4. Helper functions (SECURITY DEFINER to safely bypass RLS on lookups)
-- ---------------------------------------------------------------------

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

-- convenience: resolve current user's employee row within an org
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

-- ---------------------------------------------------------------------
-- 5. Enable Row Level Security everywhere
-- ---------------------------------------------------------------------
alter table organizations enable row level security;
alter table user_profiles enable row level security;
alter table organization_memberships enable row level security;
alter table departments enable row level security;
alter table job_titles enable row level security;
alter table locations enable row level security;
alter table employees enable row level security;
alter table invitations enable row level security;
alter table leave_types enable row level security;
alter table leave_balances enable row level security;
alter table leave_requests enable row level security;
alter table attendance_entries enable row level security;
alter table onboarding_templates enable row level security;
alter table onboarding_template_tasks enable row level security;
alter table employee_onboarding_tasks enable row level security;
alter table employee_documents enable row level security;
alter table audit_logs enable row level security;

-- ---------------------------------------------------------------------
-- 6. Policies
-- ---------------------------------------------------------------------

-- 6.1 organizations: any active member can read; only Admin can update
drop policy if exists org_select on organizations;
create policy org_select on organizations for select
  using (is_org_member(id));

drop policy if exists org_update on organizations;
create policy org_update on organizations for update
  using (has_org_role(id, array['ADMIN']::organization_role[]));

-- 6.2 user_profiles: user manages their own profile
drop policy if exists user_profiles_self on user_profiles;
create policy user_profiles_self on user_profiles for all
  using (id = auth.uid())
  with check (id = auth.uid());

-- 6.3 organization_memberships: members can see memberships in their org;
--     only Admin/HR can modify
drop policy if exists memberships_select on organization_memberships;
create policy memberships_select on organization_memberships for select
  using (is_org_member(organization_id));

drop policy if exists memberships_modify on organization_memberships;
create policy memberships_modify on organization_memberships for all
  using (has_org_role(organization_id, array['ADMIN','HR']::organization_role[]))
  with check (has_org_role(organization_id, array['ADMIN','HR']::organization_role[]));

-- 6.4 departments / job_titles / locations: members read, Admin/HR write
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

-- 6.5 employees
--     - Any org member can SELECT (directory-level info; apply field-level
--       masking of private fields in application code / views, since RLS
--       is row-level not column-level)
--     - Self, manager-of, and Admin/HR can see the same rows; app layer
--       is still responsible for hiding private columns from managers
drop policy if exists employees_select on employees;
create policy employees_select on employees for select
  using (
    is_org_member(organization_id)
  );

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

-- 6.6 invitations: Admin/HR only
drop policy if exists invitations_all on invitations;
create policy invitations_all on invitations for all
  using (has_org_role(organization_id, array['ADMIN','HR']::organization_role[]))
  with check (has_org_role(organization_id, array['ADMIN','HR']::organization_role[]));

-- 6.7 leave_types: members read, Admin/HR write
drop policy if exists leave_types_select on leave_types;
create policy leave_types_select on leave_types for select
  using (is_org_member(organization_id));
drop policy if exists leave_types_modify on leave_types;
create policy leave_types_modify on leave_types for all
  using (has_org_role(organization_id, array['ADMIN','HR']::organization_role[]))
  with check (has_org_role(organization_id, array['ADMIN','HR']::organization_role[]));

-- 6.8 leave_balances: self, manager (of the employee), Admin/HR
drop policy if exists leave_balances_select on leave_balances;
create policy leave_balances_select on leave_balances for select
  using (
    has_org_role(organization_id, array['ADMIN','HR']::organization_role[])
    or is_employee_self(employee_id)
    or is_employee_manager(employee_id)
  );
drop policy if exists leave_balances_modify on leave_balances;
create policy leave_balances_modify on leave_balances for all
  using (has_org_role(organization_id, array['ADMIN','HR']::organization_role[]))
  with check (has_org_role(organization_id, array['ADMIN','HR']::organization_role[]));

-- 6.9 leave_requests
drop policy if exists leave_requests_select on leave_requests;
create policy leave_requests_select on leave_requests for select
  using (
    has_org_role(organization_id, array['ADMIN','HR']::organization_role[])
    or is_employee_self(employee_id)
    or is_employee_manager(employee_id)
  );

drop policy if exists leave_requests_insert on leave_requests;
create policy leave_requests_insert on leave_requests for insert
  with check (is_employee_self(employee_id));

drop policy if exists leave_requests_update on leave_requests;
create policy leave_requests_update on leave_requests for update
  using (
    has_org_role(organization_id, array['ADMIN','HR']::organization_role[])
    or is_employee_manager(employee_id)
    or is_employee_self(employee_id)
  )
  with check (
    has_org_role(organization_id, array['ADMIN','HR']::organization_role[])
    or is_employee_manager(employee_id)
    or is_employee_self(employee_id)
  );

-- 6.10 attendance_entries
drop policy if exists attendance_select on attendance_entries;
create policy attendance_select on attendance_entries for select
  using (
    has_org_role(organization_id, array['ADMIN','HR']::organization_role[])
    or is_employee_self(employee_id)
    or is_employee_manager(employee_id)
  );

drop policy if exists attendance_insert on attendance_entries;
create policy attendance_insert on attendance_entries for insert
  with check (
    is_employee_self(employee_id)
    or has_org_role(organization_id, array['ADMIN','HR']::organization_role[])
  );

drop policy if exists attendance_update on attendance_entries;
create policy attendance_update on attendance_entries for update
  using (
    has_org_role(organization_id, array['ADMIN','HR']::organization_role[])
    or (is_employee_self(employee_id) and status = 'OPEN')
  )
  with check (
    has_org_role(organization_id, array['ADMIN','HR']::organization_role[])
    or (is_employee_self(employee_id) and status = 'OPEN')
  );

-- 6.11 onboarding_templates / template tasks: members read, Admin/HR write
drop policy if exists onboarding_templates_select on onboarding_templates;
create policy onboarding_templates_select on onboarding_templates for select
  using (is_org_member(organization_id));
drop policy if exists onboarding_templates_modify on onboarding_templates;
create policy onboarding_templates_modify on onboarding_templates for all
  using (has_org_role(organization_id, array['ADMIN','HR']::organization_role[]))
  with check (has_org_role(organization_id, array['ADMIN','HR']::organization_role[]));

drop policy if exists onboarding_template_tasks_select on onboarding_template_tasks;
create policy onboarding_template_tasks_select on onboarding_template_tasks for select
  using (is_org_member(organization_id));
drop policy if exists onboarding_template_tasks_modify on onboarding_template_tasks;
create policy onboarding_template_tasks_modify on onboarding_template_tasks for all
  using (has_org_role(organization_id, array['ADMIN','HR']::organization_role[]))
  with check (has_org_role(organization_id, array['ADMIN','HR']::organization_role[]));

-- 6.12 employee_onboarding_tasks: self, assignee, manager, Admin/HR
drop policy if exists employee_onboarding_tasks_select on employee_onboarding_tasks;
create policy employee_onboarding_tasks_select on employee_onboarding_tasks for select
  using (
    has_org_role(organization_id, array['ADMIN','HR']::organization_role[])
    or is_employee_self(employee_id)
    or is_employee_manager(employee_id)
    or is_employee_self(assignee_employee_id)
  );

drop policy if exists employee_onboarding_tasks_modify on employee_onboarding_tasks;
create policy employee_onboarding_tasks_modify on employee_onboarding_tasks for all
  using (
    has_org_role(organization_id, array['ADMIN','HR']::organization_role[])
    or is_employee_self(assignee_employee_id)
  )
  with check (
    has_org_role(organization_id, array['ADMIN','HR']::organization_role[])
    or is_employee_self(assignee_employee_id)
  );

-- 6.13 employee_documents: self, Admin/HR only (managers excluded per spec)
drop policy if exists employee_documents_select on employee_documents;
create policy employee_documents_select on employee_documents for select
  using (
    has_org_role(organization_id, array['ADMIN','HR']::organization_role[])
    or is_employee_self(employee_id)
  );

drop policy if exists employee_documents_modify on employee_documents;
create policy employee_documents_modify on employee_documents for all
  using (
    has_org_role(organization_id, array['ADMIN','HR']::organization_role[])
    or is_employee_self(employee_id)
  )
  with check (
    has_org_role(organization_id, array['ADMIN','HR']::organization_role[])
    or is_employee_self(employee_id)
  );

-- 6.14 audit_logs: Admin always, HR optional (kept as read for HR here;
--      tighten to ADMIN-only if you want HR excluded)
drop policy if exists audit_logs_select on audit_logs;
create policy audit_logs_select on audit_logs for select
  using (has_org_role(organization_id, array['ADMIN','HR']::organization_role[]));

drop policy if exists audit_logs_insert on audit_logs;
create policy audit_logs_insert on audit_logs for insert
  with check (is_org_member(organization_id));

-- ---------------------------------------------------------------------
-- 7. updated_at auto-touch trigger (nice-to-have, not in spec but useful)
-- ---------------------------------------------------------------------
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
    select unnest(array[
      'organizations','user_profiles','organization_memberships','departments',
      'job_titles','locations','employees','invitations','leave_types',
      'leave_balances','leave_requests','attendance_entries',
      'onboarding_templates','onboarding_template_tasks','employee_onboarding_tasks'
    ])
  loop
    execute format(
      'drop trigger if exists trg_set_updated_at on %I; create trigger trg_set_updated_at before update on %I for each row execute function set_updated_at();',
      t, t
    );
  end loop;
end $$;

-- =====================================================================
-- Done. Next steps in Supabase:
-- 1. Create a private Storage bucket, e.g. "employee-documents".
-- 2. Add storage.objects policies mirroring the employee_documents RLS
--    above (path convention: organizations/{organizationId}/employees/{employeeId}/...).
-- 3. Seed one organization + one ADMIN membership to bootstrap access.
-- =====================================================================