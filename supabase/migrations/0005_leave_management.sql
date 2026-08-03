

create extension if not exists btree_gist;

do $$ begin
  create type leave_request_status as enum ('PENDING','APPROVED','REJECTED','CANCELLED');
exception when duplicate_object then null; end $$;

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

create index if not exists idx_leave_types_org on leave_types(organization_id);
create index if not exists idx_leave_balances_org on leave_balances(organization_id);
create index if not exists idx_leave_balances_employee on leave_balances(employee_id);

create index if not exists idx_leave_requests_org on leave_requests(organization_id);
create index if not exists idx_leave_requests_status on leave_requests(status);
create index if not exists idx_leave_requests_employee_dates
  on leave_requests(employee_id, start_date, end_date);

create index if not exists idx_leave_requests_who_is_out
  on leave_requests using gist (organization_id, daterange(start_date, end_date, '[]'))
  where status = 'APPROVED';

do $$ begin
  alter table leave_requests
    add constraint leave_requests_no_overlap
    exclude using gist (
      employee_id with =,
      daterange(start_date, end_date, '[]') with &&
    ) where (status in ('PENDING','APPROVED'));
exception when duplicate_object then null; end $$;

alter table leave_types enable row level security;
alter table leave_balances enable row level security;
alter table leave_requests enable row level security;

drop policy if exists leave_types_select on leave_types;
create policy leave_types_select on leave_types for select
  using (is_org_member(organization_id));
drop policy if exists leave_types_modify on leave_types;
create policy leave_types_modify on leave_types for all
  using (has_org_role(organization_id, array['ADMIN','HR']::organization_role[]))
  with check (has_org_role(organization_id, array['ADMIN','HR']::organization_role[]));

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

do $$
declare
  t text;
begin
  for t in
    select unnest(array['leave_types','leave_balances','leave_requests'])
  loop
    execute format(
      'drop trigger if exists trg_set_updated_at on %I; create trigger trg_set_updated_at before update on %I for each row execute function set_updated_at();',
      t, t
    );
  end loop;
end $$;

create or replace function fn_create_leave_request(
  p_organization_id uuid,
  p_leave_type_id uuid,
  p_start_date date,
  p_end_date date,
  p_requested_days numeric,
  p_reason text default null
) returns leave_requests
language plpgsql
security definer
set search_path = public
as $$
declare
  v_employee_id uuid;
  v_leave_type leave_types%rowtype;
  v_balance leave_balances%rowtype;
  v_available numeric;
  v_year int;
  v_request leave_requests%rowtype;
begin
  if not is_org_member(p_organization_id) then
    raise exception 'You are not a member of this organization.';
  end if;

  v_employee_id := current_employee_id(p_organization_id);
  if v_employee_id is null then
    raise exception 'No employee record is linked to your account.';
  end if;

  if p_end_date < p_start_date then
    raise exception 'End date must be on or after the start date.';
  end if;

  if p_requested_days <= 0 or p_requested_days > (p_end_date - p_start_date + 1) then
    raise exception 'The selected dates do not include any working days.';
  end if;

  select * into v_leave_type from leave_types
    where id = p_leave_type_id and organization_id = p_organization_id and is_active;
  if not found then
    raise exception 'This leave type is not available.';
  end if;

  v_year := extract(year from p_start_date)::int;

  insert into leave_balances (organization_id, employee_id, leave_type_id, year)
    values (p_organization_id, v_employee_id, p_leave_type_id, v_year)
    on conflict (employee_id, leave_type_id, year) do nothing;

  select * into v_balance from leave_balances
    where employee_id = v_employee_id and leave_type_id = p_leave_type_id and year = v_year
    for update;

  v_available := v_balance.allocated_days + v_balance.adjustment_days
                 - v_balance.used_days - v_balance.pending_days;

  if v_available < p_requested_days and not v_leave_type.allow_negative_balance then
    raise exception 'Insufficient leave balance for the selected dates.';
  end if;

  begin
    insert into leave_requests (
      organization_id, employee_id, leave_type_id, start_date, end_date,
      requested_days, reason, status, requested_at
    ) values (
      p_organization_id, v_employee_id, p_leave_type_id, p_start_date, p_end_date,
      p_requested_days, p_reason, 'PENDING', now()
    ) returning * into v_request;
  exception when exclusion_violation then
    raise exception 'You already have an active leave request that overlaps these dates.';
  end;

  update leave_balances set pending_days = pending_days + p_requested_days
    where id = v_balance.id;

  insert into audit_logs (organization_id, actor_user_id, action, entity_type, entity_id, after_values)
  values (p_organization_id, auth.uid(), 'leave_request.create', 'leave_request', v_request.id,
    jsonb_build_object('leave_type_id', p_leave_type_id, 'start_date', p_start_date,
      'end_date', p_end_date, 'requested_days', p_requested_days, 'status', 'PENDING'));

  return v_request;
end;
$$;

create or replace function fn_approve_leave_request(p_request_id uuid)
returns leave_requests
language plpgsql
security definer
set search_path = public
as $$
declare
  v_request leave_requests%rowtype;
  v_balance leave_balances%rowtype;
  v_approver_employee_id uuid;
begin
  select * into v_request from leave_requests where id = p_request_id for update;
  if not found then
    raise exception 'Leave request not found.';
  end if;

  if not is_org_member(v_request.organization_id) then
    raise exception 'You are not a member of this organization.';
  end if;

  if v_request.status <> 'PENDING' then
    raise exception 'This request is no longer pending approval.';
  end if;

  if not (
    has_org_role(v_request.organization_id, array['ADMIN','HR']::organization_role[])
    or is_employee_manager(v_request.employee_id)
  ) then
    raise exception 'You are not authorized to approve this request.';
  end if;

  select * into v_balance from leave_balances
    where employee_id = v_request.employee_id
      and leave_type_id = v_request.leave_type_id
      and year = extract(year from v_request.start_date)::int
    for update;
  if not found then
    raise exception 'Balance record for this request could not be found.';
  end if;

  update leave_balances
    set pending_days = pending_days - v_request.requested_days,
        used_days = used_days + v_request.requested_days
    where id = v_balance.id;

  v_approver_employee_id := current_employee_id(v_request.organization_id);

  update leave_requests
    set status = 'APPROVED', approver_employee_id = v_approver_employee_id, decided_at = now()
    where id = p_request_id
    returning * into v_request;

  insert into audit_logs (organization_id, actor_user_id, action, entity_type, entity_id, before_values, after_values)
  values (v_request.organization_id, auth.uid(), 'leave_request.approve', 'leave_request', v_request.id,
    jsonb_build_object('status', 'PENDING'),
    jsonb_build_object('status', 'APPROVED', 'approver_employee_id', v_approver_employee_id));

  return v_request;
end;
$$;

create or replace function fn_reject_leave_request(p_request_id uuid, p_comment text default null)
returns leave_requests
language plpgsql
security definer
set search_path = public
as $$
declare
  v_request leave_requests%rowtype;
  v_balance leave_balances%rowtype;
  v_approver_employee_id uuid;
begin
  select * into v_request from leave_requests where id = p_request_id for update;
  if not found then
    raise exception 'Leave request not found.';
  end if;

  if not is_org_member(v_request.organization_id) then
    raise exception 'You are not a member of this organization.';
  end if;

  if v_request.status <> 'PENDING' then
    raise exception 'This request is no longer pending approval.';
  end if;

  if not (
    has_org_role(v_request.organization_id, array['ADMIN','HR']::organization_role[])
    or is_employee_manager(v_request.employee_id)
  ) then
    raise exception 'You are not authorized to reject this request.';
  end if;

  select * into v_balance from leave_balances
    where employee_id = v_request.employee_id
      and leave_type_id = v_request.leave_type_id
      and year = extract(year from v_request.start_date)::int
    for update;
  if not found then
    raise exception 'Balance record for this request could not be found.';
  end if;

  update leave_balances set pending_days = pending_days - v_request.requested_days
    where id = v_balance.id;

  v_approver_employee_id := current_employee_id(v_request.organization_id);

  update leave_requests
    set status = 'REJECTED', approver_employee_id = v_approver_employee_id,
        approver_comment = p_comment, decided_at = now()
    where id = p_request_id
    returning * into v_request;

  insert into audit_logs (organization_id, actor_user_id, action, entity_type, entity_id, before_values, after_values)
  values (v_request.organization_id, auth.uid(), 'leave_request.reject', 'leave_request', v_request.id,
    jsonb_build_object('status', 'PENDING'),
    jsonb_build_object('status', 'REJECTED', 'approver_employee_id', v_approver_employee_id, 'comment', p_comment));

  return v_request;
end;
$$;

create or replace function fn_cancel_leave_request(p_request_id uuid)
returns leave_requests
language plpgsql
security definer
set search_path = public
as $$
declare
  v_request leave_requests%rowtype;
  v_balance leave_balances%rowtype;
  v_old_status leave_request_status;
  v_is_admin_hr boolean;
  v_is_self boolean;
begin
  select * into v_request from leave_requests where id = p_request_id for update;
  if not found then
    raise exception 'Leave request not found.';
  end if;
  v_old_status := v_request.status;

  if not is_org_member(v_request.organization_id) then
    raise exception 'You are not a member of this organization.';
  end if;

  v_is_admin_hr := has_org_role(v_request.organization_id, array['ADMIN','HR']::organization_role[]);
  v_is_self := is_employee_self(v_request.employee_id);

  if v_old_status = 'PENDING' then
    if not (v_is_self or v_is_admin_hr) then
      raise exception 'You are not authorized to cancel this request.';
    end if;
  elsif v_old_status = 'APPROVED' then
    if not v_is_admin_hr then
      raise exception 'Only an administrator or HR can cancel an approved request.';
    end if;
  else
    raise exception 'This request can no longer be cancelled.';
  end if;

  select * into v_balance from leave_balances
    where employee_id = v_request.employee_id
      and leave_type_id = v_request.leave_type_id
      and year = extract(year from v_request.start_date)::int
    for update;
  if not found then
    raise exception 'Balance record for this request could not be found.';
  end if;

  if v_old_status = 'PENDING' then
    update leave_balances set pending_days = pending_days - v_request.requested_days
      where id = v_balance.id;
  else
    update leave_balances set used_days = used_days - v_request.requested_days
      where id = v_balance.id;
  end if;

  update leave_requests set status = 'CANCELLED', decided_at = now()
    where id = p_request_id
    returning * into v_request;

  insert into audit_logs (organization_id, actor_user_id, action, entity_type, entity_id, before_values, after_values)
  values (v_request.organization_id, auth.uid(), 'leave_request.cancel', 'leave_request', v_request.id,
    jsonb_build_object('status', v_old_status), jsonb_build_object('status', 'CANCELLED'));

  return v_request;
end;
$$;
