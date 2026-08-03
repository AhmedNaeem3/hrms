
do $$ begin
  create type project_lifecycle as enum ('ACTIVE','ARCHIVED');
exception when duplicate_object then null; end $$;

do $$ begin
  create type task_priority as enum ('LOW','MEDIUM','HIGH','URGENT');
exception when duplicate_object then null; end $$;

create table if not exists projects (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id) on delete cascade,
  name text not null,
  description text,
  owner_employee_id uuid references employees(id) on delete set null,
  status project_lifecycle not null default 'ACTIVE',
  created_by uuid not null references employees(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists project_members (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id) on delete cascade,
  project_id uuid not null references projects(id) on delete cascade,
  employee_id uuid not null references employees(id) on delete cascade,
  added_by uuid references employees(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (project_id, employee_id)
);

create table if not exists project_statuses (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id) on delete cascade,
  project_id uuid not null references projects(id) on delete cascade,
  name text not null,
  color text not null default 'neutral',
  sort_order integer not null default 0,
  is_default boolean not null default false,
  is_terminal boolean not null default false,
  notify_manager_on_enter boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (project_id, name)
);

create table if not exists tasks (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id) on delete cascade,
  project_id uuid not null references projects(id) on delete cascade,
  status_id uuid not null references project_statuses(id) on delete restrict,
  title text not null,
  description text,
  priority task_priority not null default 'MEDIUM',
  due_date date,
  external_link text,
  sort_order double precision not null default 0,
  created_by uuid not null references employees(id) on delete set null,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists task_assignees (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id) on delete cascade,
  task_id uuid not null references tasks(id) on delete cascade,
  employee_id uuid not null references employees(id) on delete cascade,
  assigned_by uuid references employees(id) on delete set null,
  assigned_at timestamptz not null default now(),
  unique (task_id, employee_id)
);

create index if not exists idx_projects_org on projects(organization_id);
create index if not exists idx_project_members_project on project_members(project_id);
create index if not exists idx_project_members_employee on project_members(employee_id);
create index if not exists idx_project_statuses_project on project_statuses(project_id, sort_order);
create index if not exists idx_tasks_project on tasks(project_id);
create index if not exists idx_tasks_project_status on tasks(project_id, status_id, sort_order);
create index if not exists idx_tasks_org_due on tasks(organization_id, due_date);
create index if not exists idx_task_assignees_task on task_assignees(task_id);
create index if not exists idx_task_assignees_employee on task_assignees(employee_id);

create or replace function is_employee_same_department(p_employee_id uuid)
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1 from employees target
    join employees caller on caller.user_id = auth.uid()
      and caller.organization_id = target.organization_id
    where target.id = p_employee_id
      and target.department_id is not null
      and target.department_id = caller.department_id
  );
$$;

create or replace function is_project_manager(p_project_id uuid)
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1 from projects p
    where p.id = p_project_id
      and (
        p.created_by = current_employee_id(p.organization_id)
        or exists (
          select 1 from project_members pm
          join employees e on e.id = pm.employee_id
          where pm.project_id = p.id and e.user_id = auth.uid()
        )
      )
  );
$$;

alter table projects enable row level security;
alter table project_members enable row level security;
alter table project_statuses enable row level security;
alter table tasks enable row level security;
alter table task_assignees enable row level security;

drop policy if exists projects_select on projects;
create policy projects_select on projects for select
  using (is_org_member(organization_id));
drop policy if exists projects_insert on projects;
create policy projects_insert on projects for insert
  with check (has_org_role(organization_id, array['ADMIN','HR','MANAGER']::organization_role[]));
drop policy if exists projects_update on projects;
create policy projects_update on projects for update
  using (has_org_role(organization_id, array['ADMIN','HR','MANAGER']::organization_role[]));
drop policy if exists projects_delete on projects;
create policy projects_delete on projects for delete
  using (has_org_role(organization_id, array['ADMIN','HR']::organization_role[]));

drop policy if exists project_members_select on project_members;
create policy project_members_select on project_members for select
  using (is_org_member(organization_id));
drop policy if exists project_members_insert on project_members;
create policy project_members_insert on project_members for insert
  with check (has_org_role(organization_id, array['ADMIN','HR','MANAGER']::organization_role[]));
drop policy if exists project_members_delete on project_members;
create policy project_members_delete on project_members for delete
  using (has_org_role(organization_id, array['ADMIN','HR','MANAGER']::organization_role[]));

drop policy if exists project_statuses_select on project_statuses;
create policy project_statuses_select on project_statuses for select
  using (is_org_member(organization_id));
drop policy if exists project_statuses_insert on project_statuses;
create policy project_statuses_insert on project_statuses for insert
  with check (has_org_role(organization_id, array['ADMIN','HR','MANAGER']::organization_role[]));
drop policy if exists project_statuses_update on project_statuses;
create policy project_statuses_update on project_statuses for update
  using (has_org_role(organization_id, array['ADMIN','HR','MANAGER']::organization_role[]));
drop policy if exists project_statuses_delete on project_statuses;
create policy project_statuses_delete on project_statuses for delete
  using (has_org_role(organization_id, array['ADMIN','HR','MANAGER']::organization_role[]));

drop policy if exists tasks_select on tasks;
create policy tasks_select on tasks for select
  using (is_org_member(organization_id));
drop policy if exists tasks_insert on tasks;
create policy tasks_insert on tasks for insert
  with check (has_org_role(organization_id, array['ADMIN','HR','MANAGER']::organization_role[]));
drop policy if exists tasks_update on tasks;
create policy tasks_update on tasks for update
  using (has_org_role(organization_id, array['ADMIN','HR','MANAGER']::organization_role[]));
drop policy if exists tasks_delete on tasks;
create policy tasks_delete on tasks for delete
  using (has_org_role(organization_id, array['ADMIN','HR']::organization_role[]));

drop policy if exists task_assignees_select on task_assignees;
create policy task_assignees_select on task_assignees for select
  using (is_org_member(organization_id));
drop policy if exists task_assignees_insert on task_assignees;
create policy task_assignees_insert on task_assignees for insert
  with check (has_org_role(organization_id, array['ADMIN','HR','MANAGER']::organization_role[]));
drop policy if exists task_assignees_delete on task_assignees;
create policy task_assignees_delete on task_assignees for delete
  using (has_org_role(organization_id, array['ADMIN','HR','MANAGER']::organization_role[]));

create or replace function fn_create_project(
  p_organization_id uuid,
  p_name text,
  p_description text,
  p_owner_employee_id uuid,
  p_statuses jsonb,
  p_member_employee_ids uuid[]
) returns projects
language plpgsql
security definer
set search_path = public
as $$
declare
  v_creator_employee_id uuid;
  v_project projects%rowtype;
  v_is_admin_hr boolean;
  v_member_id uuid;
begin
  v_is_admin_hr := has_org_role(p_organization_id, array['ADMIN','HR']::organization_role[]);
  if not (v_is_admin_hr or has_org_role(p_organization_id, array['MANAGER']::organization_role[])) then
    raise exception 'You do not have permission to create projects.';
  end if;

  v_creator_employee_id := current_employee_id(p_organization_id);
  if v_creator_employee_id is null then
    raise exception 'No employee record is linked to your account.';
  end if;

  if not v_is_admin_hr and p_member_employee_ids is not null then
    foreach v_member_id in array p_member_employee_ids loop
      if not is_employee_same_department(v_member_id) then
        raise exception 'Employee % is outside your department and cannot be added.', v_member_id;
      end if;
    end loop;
  end if;

  insert into projects (organization_id, name, description, owner_employee_id, created_by)
  values (p_organization_id, p_name, p_description, coalesce(p_owner_employee_id, v_creator_employee_id), v_creator_employee_id)
  returning * into v_project;

  insert into project_statuses (organization_id, project_id, name, color, sort_order, is_default, is_terminal, notify_manager_on_enter)
  select
    p_organization_id,
    v_project.id,
    (elem->>'name')::text,
    coalesce(elem->>'color', 'neutral'),
    coalesce((elem->>'sortOrder')::int, (ordinality - 1)::int),
    coalesce((elem->>'isDefault')::boolean, false),
    coalesce((elem->>'isTerminal')::boolean, false),
    coalesce((elem->>'notifyManagerOnEnter')::boolean, false)
  from jsonb_array_elements(p_statuses) with ordinality as t(elem, ordinality);

  if not exists (select 1 from project_statuses where project_id = v_project.id and is_default) then
    raise exception 'At least one status column must be marked as default.';
  end if;

  insert into project_members (organization_id, project_id, employee_id, added_by)
  values (p_organization_id, v_project.id, v_creator_employee_id, v_creator_employee_id)
  on conflict (project_id, employee_id) do nothing;

  if p_owner_employee_id is not null and p_owner_employee_id <> v_creator_employee_id then
    insert into project_members (organization_id, project_id, employee_id, added_by)
    values (p_organization_id, v_project.id, p_owner_employee_id, v_creator_employee_id)
    on conflict (project_id, employee_id) do nothing;
  end if;

  if p_member_employee_ids is not null then
    insert into project_members (organization_id, project_id, employee_id, added_by)
    select p_organization_id, v_project.id, emp_id, v_creator_employee_id
    from unnest(p_member_employee_ids) as emp_id
    on conflict (project_id, employee_id) do nothing;
  end if;

  return v_project;
end;
$$;

create or replace function fn_update_project_statuses(p_project_id uuid, p_statuses jsonb)
returns setof project_statuses
language plpgsql
security definer
set search_path = public
as $$
declare
  v_project projects%rowtype;
  v_default_count int;
  v_blocking_count int;
begin
  select * into v_project from projects where id = p_project_id;
  if not found then raise exception 'Project not found.'; end if;

  if not (
    has_org_role(v_project.organization_id, array['ADMIN','HR']::organization_role[])
    or (has_org_role(v_project.organization_id, array['MANAGER']::organization_role[]) and is_project_manager(p_project_id))
  ) then
    raise exception 'You do not have permission to manage this project''s status columns.';
  end if;

  select count(*) into v_default_count
  from jsonb_array_elements(p_statuses) as elem
  where (elem->>'isDefault')::boolean;
  if v_default_count <> 1 then
    raise exception 'Exactly one status column must be marked as default.';
  end if;

  select count(*) into v_blocking_count
  from project_statuses ps
  where ps.project_id = p_project_id
    and ps.id not in (
      select (elem->>'id')::uuid from jsonb_array_elements(p_statuses) as elem where elem->>'id' is not null
    )
    and exists (select 1 from tasks t where t.status_id = ps.id);
  if v_blocking_count > 0 then
    raise exception 'Cannot remove a status column that still has tasks in it. Move those tasks first.';
  end if;

  delete from project_statuses ps
  where ps.project_id = p_project_id
    and ps.id not in (
      select (elem->>'id')::uuid from jsonb_array_elements(p_statuses) as elem where elem->>'id' is not null
    );

  update project_statuses ps set
    name = elem->>'name',
    color = coalesce(elem->>'color', 'neutral'),
    sort_order = coalesce((elem->>'sortOrder')::int, ps.sort_order),
    is_default = coalesce((elem->>'isDefault')::boolean, false),
    is_terminal = coalesce((elem->>'isTerminal')::boolean, false),
    notify_manager_on_enter = coalesce((elem->>'notifyManagerOnEnter')::boolean, false),
    updated_at = now()
  from jsonb_array_elements(p_statuses) as elem
  where elem->>'id' is not null
    and ps.id = (elem->>'id')::uuid
    and ps.project_id = p_project_id;

  insert into project_statuses (organization_id, project_id, name, color, sort_order, is_default, is_terminal, notify_manager_on_enter)
  select
    v_project.organization_id, p_project_id,
    elem->>'name',
    coalesce(elem->>'color', 'neutral'),
    coalesce((elem->>'sortOrder')::int, 0),
    coalesce((elem->>'isDefault')::boolean, false),
    coalesce((elem->>'isTerminal')::boolean, false),
    coalesce((elem->>'notifyManagerOnEnter')::boolean, false)
  from jsonb_array_elements(p_statuses) as elem
  where elem->>'id' is null;

  return query select * from project_statuses where project_id = p_project_id order by sort_order;
end;
$$;

create or replace function fn_update_project(
  p_project_id uuid,
  p_name text,
  p_description text,
  p_owner_employee_id uuid,
  p_status project_lifecycle
) returns projects
language plpgsql
security definer
set search_path = public
as $$
declare
  v_project projects%rowtype;
begin
  select * into v_project from projects where id = p_project_id;
  if not found then raise exception 'Project not found.'; end if;

  if not (
    has_org_role(v_project.organization_id, array['ADMIN','HR']::organization_role[])
    or (has_org_role(v_project.organization_id, array['MANAGER']::organization_role[]) and is_project_manager(p_project_id))
  ) then
    raise exception 'You do not have permission to edit this project.';
  end if;

  update projects set
    name = p_name,
    description = nullif(p_description, ''),
    owner_employee_id = p_owner_employee_id,
    status = p_status,
    updated_at = now()
  where id = p_project_id
  returning * into v_project;

  return v_project;
end;
$$;

create or replace function fn_add_project_member(p_project_id uuid, p_employee_id uuid)
returns project_members
language plpgsql
security definer
set search_path = public
as $$
declare
  v_project projects%rowtype;
  v_is_admin_hr boolean;
  v_is_project_manager boolean;
  v_member project_members%rowtype;
begin
  select * into v_project from projects where id = p_project_id;
  if not found then raise exception 'Project not found.'; end if;

  v_is_admin_hr := has_org_role(v_project.organization_id, array['ADMIN','HR']::organization_role[]);
  v_is_project_manager := has_org_role(v_project.organization_id, array['MANAGER']::organization_role[]) and is_project_manager(p_project_id);

  if not (v_is_admin_hr or v_is_project_manager) then
    raise exception 'You do not have permission to manage members on this project.';
  end if;

  if not v_is_admin_hr and not is_employee_same_department(p_employee_id) then
    raise exception 'Employee is outside your department and cannot be added.';
  end if;

  insert into project_members (organization_id, project_id, employee_id, added_by)
  values (v_project.organization_id, p_project_id, p_employee_id, current_employee_id(v_project.organization_id))
  on conflict (project_id, employee_id) do nothing;

  select * into v_member from project_members where project_id = p_project_id and employee_id = p_employee_id;
  return v_member;
end;
$$;

create or replace function fn_remove_project_member(p_project_id uuid, p_employee_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_project projects%rowtype;
  v_is_admin_hr boolean;
  v_is_project_manager boolean;
begin
  select * into v_project from projects where id = p_project_id;
  if not found then raise exception 'Project not found.'; end if;

  v_is_admin_hr := has_org_role(v_project.organization_id, array['ADMIN','HR']::organization_role[]);
  v_is_project_manager := has_org_role(v_project.organization_id, array['MANAGER']::organization_role[]) and is_project_manager(p_project_id);

  if not (v_is_admin_hr or v_is_project_manager) then
    raise exception 'You do not have permission to manage members on this project.';
  end if;

  delete from project_members where project_id = p_project_id and employee_id = p_employee_id;

  delete from task_assignees ta
    using tasks t
    where ta.task_id = t.id and t.project_id = p_project_id and ta.employee_id = p_employee_id;
end;
$$;

create or replace function fn_create_task(
  p_organization_id uuid,
  p_project_id uuid,
  p_status_id uuid,
  p_title text,
  p_description text,
  p_priority task_priority,
  p_due_date date,
  p_external_link text,
  p_assignee_employee_ids uuid[]
) returns tasks
language plpgsql
security definer
set search_path = public
as $$
declare
  v_project projects%rowtype;
  v_status project_statuses%rowtype;
  v_creator_employee_id uuid;
  v_is_admin_hr boolean;
  v_is_project_manager boolean;
  v_task tasks%rowtype;
  v_employee_id uuid;
begin
  select * into v_project from projects where id = p_project_id and organization_id = p_organization_id;
  if not found then raise exception 'Project not found.'; end if;

  v_is_admin_hr := has_org_role(p_organization_id, array['ADMIN','HR']::organization_role[]);
  v_is_project_manager := has_org_role(p_organization_id, array['MANAGER']::organization_role[]) and is_project_manager(p_project_id);
  if not (v_is_admin_hr or v_is_project_manager) then
    raise exception 'You do not have permission to create tasks on this project.';
  end if;

  select * into v_status from project_statuses where id = p_status_id and project_id = p_project_id;
  if not found then raise exception 'Status column not found on this project.'; end if;

  if not v_is_admin_hr and p_assignee_employee_ids is not null then
    foreach v_employee_id in array p_assignee_employee_ids loop
      if not is_employee_same_department(v_employee_id) then
        raise exception 'Employee % is outside your department and cannot be assigned.', v_employee_id;
      end if;
    end loop;
  end if;

  v_creator_employee_id := current_employee_id(p_organization_id);
  if v_creator_employee_id is null then
    raise exception 'No employee record is linked to your account.';
  end if;

  insert into tasks (organization_id, project_id, status_id, title, description, priority, due_date, external_link, created_by)
  values (p_organization_id, p_project_id, p_status_id, p_title, nullif(p_description, ''), coalesce(p_priority, 'MEDIUM'), p_due_date, nullif(p_external_link, ''), v_creator_employee_id)
  returning * into v_task;

  if array_length(p_assignee_employee_ids, 1) is not null then

    insert into project_members (organization_id, project_id, employee_id, added_by)
    select p_organization_id, p_project_id, emp_id, v_creator_employee_id
    from unnest(p_assignee_employee_ids) as emp_id
    on conflict (project_id, employee_id) do nothing;

    with inserted as (
      insert into task_assignees (organization_id, task_id, employee_id, assigned_by)
      select p_organization_id, v_task.id, emp_id, v_creator_employee_id
      from unnest(p_assignee_employee_ids) as emp_id
      on conflict (task_id, employee_id) do nothing
      returning employee_id
    )
    insert into notifications (organization_id, recipient_employee_id, type, entity_type, entity_id, message)
    select p_organization_id, employee_id, 'task_assigned', 'project_task', v_task.id,
      'You were assigned to "' || v_task.title || '" in ' || v_project.name
    from inserted;
  end if;

  return v_task;
end;
$$;

create or replace function fn_update_task(
  p_task_id uuid,
  p_title text,
  p_description text,
  p_priority task_priority,
  p_due_date date,
  p_external_link text
) returns tasks
language plpgsql
security definer
set search_path = public
as $$
declare
  v_task tasks%rowtype;
begin
  select * into v_task from tasks where id = p_task_id;
  if not found then raise exception 'Task not found.'; end if;

  if not (
    has_org_role(v_task.organization_id, array['ADMIN','HR']::organization_role[])
    or (has_org_role(v_task.organization_id, array['MANAGER']::organization_role[]) and is_project_manager(v_task.project_id))
  ) then
    raise exception 'You do not have permission to edit this task.';
  end if;

  update tasks set
    title = p_title,
    description = nullif(p_description, ''),
    priority = coalesce(p_priority, priority),
    due_date = p_due_date,
    external_link = nullif(p_external_link, ''),
    updated_at = now()
  where id = p_task_id
  returning * into v_task;

  return v_task;
end;
$$;

create or replace function fn_delete_task(p_task_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_task tasks%rowtype;
begin
  select * into v_task from tasks where id = p_task_id;
  if not found then raise exception 'Task not found.'; end if;

  if not has_org_role(v_task.organization_id, array['ADMIN','HR']::organization_role[]) then
    raise exception 'Only Admin or HR can delete tasks.';
  end if;

  delete from tasks where id = p_task_id;
end;
$$;

create or replace function fn_assign_task(p_task_id uuid, p_employee_ids uuid[])
returns setof task_assignees
language plpgsql
security definer
set search_path = public
as $$
declare
  v_task tasks%rowtype;
  v_employee_id uuid;
  v_is_admin_hr boolean;
  v_is_project_manager boolean;
  v_project_name text;
  v_actor_employee_id uuid;
begin
  select * into v_task from tasks where id = p_task_id;
  if not found then raise exception 'Task not found.'; end if;

  v_is_admin_hr := has_org_role(v_task.organization_id, array['ADMIN','HR']::organization_role[]);
  v_is_project_manager := has_org_role(v_task.organization_id, array['MANAGER']::organization_role[]) and is_project_manager(v_task.project_id);

  if not (v_is_admin_hr or v_is_project_manager) then
    raise exception 'You do not have permission to assign tasks on this project.';
  end if;

  if not v_is_admin_hr then
    foreach v_employee_id in array p_employee_ids loop
      if not is_employee_same_department(v_employee_id) then
        raise exception 'Employee % is outside your department and cannot be assigned.', v_employee_id;
      end if;
    end loop;
  end if;

  v_actor_employee_id := current_employee_id(v_task.organization_id);
  select name into v_project_name from projects where id = v_task.project_id;

  insert into project_members (organization_id, project_id, employee_id, added_by)
  select v_task.organization_id, v_task.project_id, emp_id, v_actor_employee_id
  from unnest(p_employee_ids) as emp_id
  on conflict (project_id, employee_id) do nothing;

  with newly_assigned as (
    insert into task_assignees (organization_id, task_id, employee_id, assigned_by)
    select v_task.organization_id, p_task_id, emp_id, v_actor_employee_id
    from unnest(p_employee_ids) as emp_id
    on conflict (task_id, employee_id) do nothing
    returning employee_id
  )
  insert into notifications (organization_id, recipient_employee_id, type, entity_type, entity_id, message)
  select v_task.organization_id, employee_id, 'task_assigned', 'project_task', p_task_id,
    'You were assigned to "' || v_task.title || '" in ' || v_project_name
  from newly_assigned;

  return query
    select * from task_assignees where task_id = p_task_id and employee_id = any(p_employee_ids);
end;
$$;

create or replace function fn_unassign_task(p_task_id uuid, p_employee_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_task tasks%rowtype;
  v_is_admin_hr boolean;
  v_is_project_manager boolean;
begin
  select * into v_task from tasks where id = p_task_id;
  if not found then raise exception 'Task not found.'; end if;

  v_is_admin_hr := has_org_role(v_task.organization_id, array['ADMIN','HR']::organization_role[]);
  v_is_project_manager := has_org_role(v_task.organization_id, array['MANAGER']::organization_role[]) and is_project_manager(v_task.project_id);

  if not (v_is_admin_hr or (v_is_project_manager and is_employee_same_department(p_employee_id))) then
    raise exception 'You do not have permission to unassign this employee.';
  end if;

  delete from task_assignees where task_id = p_task_id and employee_id = p_employee_id;
end;
$$;

create or replace function fn_move_task_status(p_task_id uuid, p_new_status_id uuid, p_new_sort_order double precision)
returns tasks
language plpgsql
security definer
set search_path = public
as $$
declare
  v_task tasks%rowtype;
  v_new_status project_statuses%rowtype;
  v_old_status project_statuses%rowtype;
  v_project projects%rowtype;
  v_manager_id uuid;
  v_notified_any boolean := false;
begin
  select * into v_task from tasks where id = p_task_id;
  if not found then raise exception 'Task not found.'; end if;

  select * into v_project from projects where id = v_task.project_id;

  select * into v_new_status from project_statuses where id = p_new_status_id and project_id = v_task.project_id;
  if not found then raise exception 'Status column not found on this project.'; end if;

  select * into v_old_status from project_statuses where id = v_task.status_id;

  if not (
    has_org_role(v_task.organization_id, array['ADMIN','HR']::organization_role[])
    or is_project_manager(v_task.project_id)
  ) then
    raise exception 'You do not have permission to move this task.';
  end if;

  update tasks set
    status_id = p_new_status_id,
    sort_order = p_new_sort_order,
    completed_at = case
      when v_new_status.is_terminal and not v_old_status.is_terminal then now()
      when not v_new_status.is_terminal then null
      else completed_at
    end,
    updated_at = now()
  where id = p_task_id
  returning * into v_task;

  if p_new_status_id <> v_old_status.id and v_new_status.notify_manager_on_enter then
    for v_manager_id in
      select distinct e.manager_employee_id
      from task_assignees ta
      join employees e on e.id = ta.employee_id
      where ta.task_id = p_task_id and e.manager_employee_id is not null
    loop
      insert into notifications (organization_id, recipient_employee_id, type, entity_type, entity_id, message)
      values (v_task.organization_id, v_manager_id, 'task_status_notify', 'project_task', p_task_id,
        '"' || v_task.title || '" moved to ' || v_new_status.name || ' in ' || v_project.name);
      v_notified_any := true;
    end loop;

    if not v_notified_any and v_project.owner_employee_id is not null then
      insert into notifications (organization_id, recipient_employee_id, type, entity_type, entity_id, message)
      values (v_task.organization_id, v_project.owner_employee_id, 'task_status_notify', 'project_task', p_task_id,
        '"' || v_task.title || '" moved to ' || v_new_status.name || ' in ' || v_project.name);
    end if;
  end if;

  return v_task;
end;
$$;

create or replace function fn_project_summary_counts(p_project_ids uuid[])
returns table(project_id uuid, member_count bigint, task_count bigint, open_task_count bigint)
language sql
security definer
set search_path = public
stable
as $$
  select
    p.id as project_id,
    (select count(*) from project_members pm where pm.project_id = p.id) as member_count,
    (select count(*) from tasks t where t.project_id = p.id) as task_count,
    (select count(*) from tasks t join project_statuses ps on ps.id = t.status_id
       where t.project_id = p.id and not ps.is_terminal) as open_task_count
  from projects p
  where p.id = any(p_project_ids);
$$;

do $$
declare
  t text;
begin
  foreach t in array array['projects','project_statuses','tasks'] loop
    execute format(
      'drop trigger if exists trg_set_updated_at on %I; create trigger trg_set_updated_at before update on %I for each row execute function set_updated_at();',
      t, t
    );
  end loop;
end $$;
