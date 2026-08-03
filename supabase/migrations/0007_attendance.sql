

do $$ begin
  create type attendance_status as enum ('OPEN','COMPLETED','MANUALLY_ADJUSTED','MISSING_CLOCK_OUT');
exception when duplicate_object then null; end $$;

do $$ begin
  create type attendance_source as enum ('WEB','ADMIN_ENTRY');
exception when duplicate_object then null; end $$;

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

create index if not exists idx_attendance_org on attendance_entries(organization_id);
create index if not exists idx_attendance_employee_date on attendance_entries(employee_id, attendance_date);
create index if not exists idx_attendance_status on attendance_entries(status);

create unique index if not exists uq_attendance_one_open_per_employee
  on attendance_entries(employee_id)
  where status = 'OPEN';

alter table attendance_entries enable row level security;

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

do $$
declare
  t text;
begin
  for t in
    select unnest(array['attendance_entries'])
  loop
    execute format(
      'drop trigger if exists trg_set_updated_at on %I; create trigger trg_set_updated_at before update on %I for each row execute function set_updated_at();',
      t, t
    );
  end loop;
end $$;

create or replace function fn_clock_in(p_organization_id uuid)
returns attendance_entries
language plpgsql
security definer
set search_path = public
as $$
declare
  v_employee_id uuid;
  v_timezone text;
  v_attendance_date date;
  v_entry attendance_entries%rowtype;
begin
  if not is_org_member(p_organization_id) then
    raise exception 'You are not a member of this organization.';
  end if;

  v_employee_id := current_employee_id(p_organization_id);
  if v_employee_id is null then
    raise exception 'No employee record is linked to your account.';
  end if;

  select timezone into v_timezone from organizations where id = p_organization_id;
  v_attendance_date := (now() at time zone coalesce(v_timezone, 'UTC'))::date;

  begin
    insert into attendance_entries (
      organization_id, employee_id, attendance_date, clock_in_at, status, source
    ) values (
      p_organization_id, v_employee_id, v_attendance_date, now(), 'OPEN', 'WEB'
    ) returning * into v_entry;
  exception when unique_violation then
    raise exception 'You are already clocked in.';
  end;

  return v_entry;
end;
$$;

create or replace function fn_clock_out(p_organization_id uuid)
returns attendance_entries
language plpgsql
security definer
set search_path = public
as $$
declare
  v_employee_id uuid;
  v_entry attendance_entries%rowtype;
  v_clock_out_at timestamptz := now();
begin
  if not is_org_member(p_organization_id) then
    raise exception 'You are not a member of this organization.';
  end if;

  v_employee_id := current_employee_id(p_organization_id);
  if v_employee_id is null then
    raise exception 'No employee record is linked to your account.';
  end if;

  select * into v_entry from attendance_entries
    where organization_id = p_organization_id
      and employee_id = v_employee_id
      and status = 'OPEN'
    for update;

  if not found then
    raise exception 'No open clock-in found.';
  end if;

  update attendance_entries
    set clock_out_at = v_clock_out_at,
        total_minutes = round(extract(epoch from (v_clock_out_at - v_entry.clock_in_at)) / 60)::int,
        status = 'COMPLETED'
    where id = v_entry.id
    returning * into v_entry;

  return v_entry;
end;
$$;

create or replace function fn_admin_upsert_attendance_entry(
  p_organization_id uuid,
  p_id uuid,
  p_employee_id uuid,
  p_attendance_date date,
  p_clock_in_at timestamptz,
  p_clock_out_at timestamptz,
  p_notes text,
  p_edit_reason text
) returns attendance_entries
language plpgsql
security definer
set search_path = public
as $$
declare
  v_actor_employee_id uuid;
  v_status attendance_status;
  v_total_minutes int;
  v_before attendance_entries%rowtype;
  v_entry attendance_entries%rowtype;
begin
  if not has_org_role(p_organization_id, array['ADMIN','HR']::organization_role[]) then
    raise exception 'You are not authorized to edit attendance entries.';
  end if;

  if p_edit_reason is null or length(trim(p_edit_reason)) = 0 then
    raise exception 'An edit reason is required.';
  end if;

  if p_clock_out_at is not null and p_clock_in_at is not null and p_clock_out_at <= p_clock_in_at then
    raise exception 'Clock-out must be after clock-in.';
  end if;

  v_actor_employee_id := current_employee_id(p_organization_id);
  v_status := case when p_clock_out_at is not null then 'MANUALLY_ADJUSTED' else 'MISSING_CLOCK_OUT' end;
  v_total_minutes := case
    when p_clock_in_at is not null and p_clock_out_at is not null
      then round(extract(epoch from (p_clock_out_at - p_clock_in_at)) / 60)::int
    else null
  end;

  if p_id is null then
    insert into attendance_entries (
      organization_id, employee_id, attendance_date, clock_in_at, clock_out_at,
      total_minutes, status, source, notes, edited_by, edit_reason
    ) values (
      p_organization_id, p_employee_id, p_attendance_date, p_clock_in_at, p_clock_out_at,
      v_total_minutes, v_status, 'ADMIN_ENTRY', p_notes, v_actor_employee_id, p_edit_reason
    ) returning * into v_entry;

    insert into audit_logs (organization_id, actor_user_id, action, entity_type, entity_id, after_values)
    values (p_organization_id, auth.uid(), 'attendance.manual_create', 'attendance_entry', v_entry.id,
      jsonb_build_object(
        'employee_id', p_employee_id, 'attendance_date', p_attendance_date,
        'clock_in_at', p_clock_in_at, 'clock_out_at', p_clock_out_at,
        'status', v_status, 'edit_reason', p_edit_reason));
  else
    select * into v_before from attendance_entries
      where id = p_id and organization_id = p_organization_id
      for update;

    if not found then
      raise exception 'Attendance entry not found.';
    end if;

    update attendance_entries
      set employee_id = p_employee_id,
          attendance_date = p_attendance_date,
          clock_in_at = p_clock_in_at,
          clock_out_at = p_clock_out_at,
          total_minutes = v_total_minutes,
          status = v_status,
          source = 'ADMIN_ENTRY',
          notes = p_notes,
          edited_by = v_actor_employee_id,
          edit_reason = p_edit_reason
      where id = p_id
      returning * into v_entry;

    insert into audit_logs (organization_id, actor_user_id, action, entity_type, entity_id, before_values, after_values)
    values (p_organization_id, auth.uid(), 'attendance.manual_edit', 'attendance_entry', v_entry.id,
      jsonb_build_object(
        'attendance_date', v_before.attendance_date, 'clock_in_at', v_before.clock_in_at,
        'clock_out_at', v_before.clock_out_at, 'status', v_before.status),
      jsonb_build_object(
        'attendance_date', p_attendance_date, 'clock_in_at', p_clock_in_at,
        'clock_out_at', p_clock_out_at, 'status', v_status, 'edit_reason', p_edit_reason));
  end if;

  return v_entry;
end;
$$;
