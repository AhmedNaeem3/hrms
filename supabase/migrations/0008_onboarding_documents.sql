

do $$ begin
  create type onboarding_task_status as enum ('TODO','IN_PROGRESS','COMPLETED','SKIPPED');
exception when duplicate_object then null; end $$;

do $$ begin
  create type onboarding_assignee_type as enum ('EMPLOYEE','MANAGER','HR');
exception when duplicate_object then null; end $$;

do $$ begin
  create type document_category as enum ('IDENTIFICATION','CONTRACT','CERTIFICATE','POLICY','OTHER');
exception when duplicate_object then null; end $$;

create table if not exists onboarding_templates (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id) on delete cascade,
  name text not null,
  description text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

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

  source_template_id uuid references onboarding_templates(id) on delete set null,
  source_template_name text,

  progress_percent int not null default 0,
  progress_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint employee_onboarding_tasks_progress_percent_check
    check (progress_percent >= 0 and progress_percent <= 100)
);

alter table employee_onboarding_tasks add column if not exists source_template_id uuid references onboarding_templates(id) on delete set null;
alter table employee_onboarding_tasks add column if not exists source_template_name text;
alter table employee_onboarding_tasks add column if not exists progress_percent int not null default 0;
alter table employee_onboarding_tasks add column if not exists progress_note text;
do $$ begin
  alter table employee_onboarding_tasks
    add constraint employee_onboarding_tasks_progress_percent_check
    check (progress_percent >= 0 and progress_percent <= 100);
exception when duplicate_object then null; end $$;

create table if not exists employee_documents (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id) on delete cascade,
  employee_id uuid not null references employees(id) on delete cascade,
  category document_category not null default 'OTHER',
  original_filename text not null,
  storage_path text not null unique,
  mime_type text not null,
  file_size bigint not null,
  uploaded_by uuid references employees(id) on delete set null,
  uploaded_at timestamptz not null default now(),
  description text,
  constraint employee_documents_file_size_check
    check (file_size > 0 and file_size <= 10485760),
  constraint employee_documents_mime_check
    check (mime_type in ('image/png','image/jpeg','application/pdf'))
);

create index if not exists idx_onboarding_templates_org on onboarding_templates(organization_id);
create index if not exists idx_onboarding_template_tasks_template on onboarding_template_tasks(template_id);

create index if not exists idx_employee_onboarding_tasks_org on employee_onboarding_tasks(organization_id);
create index if not exists idx_employee_onboarding_tasks_employee on employee_onboarding_tasks(employee_id);
create index if not exists idx_employee_onboarding_tasks_assignee_status
  on employee_onboarding_tasks(assignee_employee_id, status);
create index if not exists idx_employee_onboarding_tasks_source_template
  on employee_onboarding_tasks(source_template_id);

create index if not exists idx_employee_documents_org on employee_documents(organization_id);
create index if not exists idx_employee_documents_employee on employee_documents(employee_id);

alter table onboarding_templates enable row level security;
alter table onboarding_template_tasks enable row level security;
alter table employee_onboarding_tasks enable row level security;
alter table employee_documents enable row level security;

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

drop policy if exists employee_onboarding_tasks_select on employee_onboarding_tasks;
create policy employee_onboarding_tasks_select on employee_onboarding_tasks for select
  using (
    has_org_role(organization_id, array['ADMIN','HR']::organization_role[])
    or is_employee_self(employee_id)
    or is_employee_manager(employee_id)
    or is_employee_self(assignee_employee_id)
  );

drop policy if exists employee_onboarding_tasks_insert on employee_onboarding_tasks;
create policy employee_onboarding_tasks_insert on employee_onboarding_tasks for insert
  with check (has_org_role(organization_id, array['ADMIN','HR']::organization_role[]));

drop policy if exists employee_onboarding_tasks_update on employee_onboarding_tasks;
create policy employee_onboarding_tasks_update on employee_onboarding_tasks for update
  using (
    has_org_role(organization_id, array['ADMIN','HR']::organization_role[])
    or is_employee_self(assignee_employee_id)
  )
  with check (
    has_org_role(organization_id, array['ADMIN','HR']::organization_role[])
    or is_employee_self(assignee_employee_id)
  );

drop policy if exists employee_onboarding_tasks_delete on employee_onboarding_tasks;
create policy employee_onboarding_tasks_delete on employee_onboarding_tasks for delete
  using (has_org_role(organization_id, array['ADMIN','HR']::organization_role[]));

drop policy if exists employee_documents_select on employee_documents;
create policy employee_documents_select on employee_documents for select
  using (
    has_org_role(organization_id, array['ADMIN','HR']::organization_role[])
    or is_employee_self(employee_id)
  );

drop policy if exists employee_documents_insert on employee_documents;
create policy employee_documents_insert on employee_documents for insert
  with check (
    has_org_role(organization_id, array['ADMIN','HR']::organization_role[])
    or is_employee_self(employee_id)
  );

drop policy if exists employee_documents_delete on employee_documents;
create policy employee_documents_delete on employee_documents for delete
  using (
    has_org_role(organization_id, array['ADMIN','HR']::organization_role[])
    or is_employee_self(uploaded_by)
  );

do $$
declare
  t text;
begin
  for t in
    select unnest(array['onboarding_templates','onboarding_template_tasks','employee_onboarding_tasks'])
  loop
    execute format(
      'drop trigger if exists trg_set_updated_at on %I; create trigger trg_set_updated_at before update on %I for each row execute function set_updated_at();',
      t, t
    );
  end loop;
end $$;

create or replace function fn_assign_onboarding_template(
  p_organization_id uuid,
  p_employee_id uuid,
  p_template_id uuid
) returns int
language plpgsql
security definer
set search_path = public
as $$
declare
  v_employee employees%rowtype;
  v_template onboarding_templates%rowtype;
  v_task onboarding_template_tasks%rowtype;
  v_assignee_employee_id uuid;
  v_task_count int := 0;
begin
  if not (
    has_org_role(p_organization_id, array['ADMIN','HR']::organization_role[])
    or is_employee_manager(p_employee_id)
  ) then
    raise exception 'You are not authorized to assign onboarding templates.';
  end if;

  select * into v_employee from employees
    where id = p_employee_id and organization_id = p_organization_id and deleted_at is null;
  if not found then
    raise exception 'Employee not found.';
  end if;

  select * into v_template from onboarding_templates
    where id = p_template_id and organization_id = p_organization_id and is_active;
  if not found then
    raise exception 'This onboarding template is not available.';
  end if;

  for v_task in
    select * from onboarding_template_tasks
      where template_id = p_template_id
      order by sort_order
  loop
    v_assignee_employee_id := case v_task.default_assignee_type
      when 'EMPLOYEE' then v_employee.id
      when 'MANAGER' then v_employee.manager_employee_id
      else null
    end;

    insert into employee_onboarding_tasks (
      organization_id, employee_id, title, description, assignee_type,
      assignee_employee_id, due_date, status, source_template_id, source_template_name
    ) values (
      p_organization_id, p_employee_id, v_task.title, v_task.description, v_task.default_assignee_type,
      v_assignee_employee_id, v_employee.join_date + v_task.due_day_offset, 'TODO',
      p_template_id, v_template.name
    );

    v_task_count := v_task_count + 1;
  end loop;

  insert into audit_logs (organization_id, actor_user_id, action, entity_type, entity_id, after_values)
  values (p_organization_id, auth.uid(), 'onboarding.template_assign', 'employee', p_employee_id,
    jsonb_build_object('template_id', p_template_id, 'task_count', v_task_count));

  return v_task_count;
end;
$$;

update storage.buckets
  set file_size_limit = 10485760
  where id = 'hrms-private';

drop policy if exists employee_documents_select on storage.objects;
create policy employee_documents_select on storage.objects for select
  using (
    bucket_id = 'hrms-private'
    and (storage.foldername(name))[1] = 'organizations'
    and (storage.foldername(name))[3] = 'employees'
    and (storage.foldername(name))[5] = 'documents'
    and (
      has_org_role(((storage.foldername(name))[2])::uuid, array['ADMIN','HR']::organization_role[])
      or is_employee_self(((storage.foldername(name))[4])::uuid)
    )
  );

drop policy if exists employee_documents_insert on storage.objects;
create policy employee_documents_insert on storage.objects for insert
  with check (
    bucket_id = 'hrms-private'
    and (storage.foldername(name))[1] = 'organizations'
    and (storage.foldername(name))[3] = 'employees'
    and (storage.foldername(name))[5] = 'documents'
    and (
      has_org_role(((storage.foldername(name))[2])::uuid, array['ADMIN','HR']::organization_role[])
      or is_employee_self(((storage.foldername(name))[4])::uuid)
    )
  );

drop policy if exists employee_documents_delete on storage.objects;
create policy employee_documents_delete on storage.objects for delete
  using (
    bucket_id = 'hrms-private'
    and (storage.foldername(name))[1] = 'organizations'
    and (storage.foldername(name))[3] = 'employees'
    and (storage.foldername(name))[5] = 'documents'
    and (
      has_org_role(((storage.foldername(name))[2])::uuid, array['ADMIN','HR']::organization_role[])
      or is_employee_self(((storage.foldername(name))[4])::uuid)
    )
  );
