

create table if not exists leave_request_attachments (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id) on delete cascade,
  leave_request_id uuid not null references leave_requests(id) on delete cascade,
  employee_id uuid not null references employees(id) on delete cascade,
  original_filename text not null,
  storage_path text not null unique,
  mime_type text not null,
  file_size bigint not null,
  uploaded_by uuid references employees(id) on delete set null,
  created_at timestamptz not null default now(),
  constraint leave_request_attachments_file_size_check
    check (file_size > 0 and file_size <= 5242880),
  constraint leave_request_attachments_mime_check
    check (mime_type in ('image/png','image/jpeg','image/webp','application/pdf'))
);

create index if not exists idx_leave_request_attachments_org on leave_request_attachments(organization_id);
create index if not exists idx_leave_request_attachments_request on leave_request_attachments(leave_request_id);
create index if not exists idx_leave_request_attachments_employee on leave_request_attachments(employee_id);

alter table leave_request_attachments enable row level security;

drop policy if exists leave_request_attachments_select on leave_request_attachments;
create policy leave_request_attachments_select on leave_request_attachments for select
  using (
    has_org_role(organization_id, array['ADMIN','HR']::organization_role[])
    or is_employee_self(employee_id)
    or is_employee_manager(employee_id)
  );

drop policy if exists leave_request_attachments_insert on leave_request_attachments;
create policy leave_request_attachments_insert on leave_request_attachments for insert
  with check (
    is_employee_self(employee_id)
    and exists (
      select 1 from leave_requests lr
      where lr.id = leave_request_id and lr.status = 'PENDING'
    )
  );

drop policy if exists leave_request_attachments_delete on leave_request_attachments;
create policy leave_request_attachments_delete on leave_request_attachments for delete
  using (
    (
      is_employee_self(uploaded_by)
      or has_org_role(organization_id, array['ADMIN','HR']::organization_role[])
    )
    and exists (
      select 1 from leave_requests lr
      where lr.id = leave_request_id and lr.status = 'PENDING'
    )
  );

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'hrms-private', 'hrms-private', false, 5242880,
  array['image/png','image/jpeg','image/webp','application/pdf']
)
on conflict (id) do update set
  public = false,
  file_size_limit = 5242880,
  allowed_mime_types = array['image/png','image/jpeg','image/webp','application/pdf'];

drop policy if exists leave_attachments_select on storage.objects;
create policy leave_attachments_select on storage.objects for select
  using (
    bucket_id = 'hrms-private'
    and (storage.foldername(name))[1] = 'organizations'
    and (storage.foldername(name))[3] = 'employees'
    and (storage.foldername(name))[5] = 'leave-requests'
    and (
      has_org_role(((storage.foldername(name))[2])::uuid, array['ADMIN','HR']::organization_role[])
      or is_employee_self(((storage.foldername(name))[4])::uuid)
      or is_employee_manager(((storage.foldername(name))[4])::uuid)
    )
  );

drop policy if exists leave_attachments_insert on storage.objects;
create policy leave_attachments_insert on storage.objects for insert
  with check (
    bucket_id = 'hrms-private'
    and (storage.foldername(name))[1] = 'organizations'
    and (storage.foldername(name))[3] = 'employees'
    and (storage.foldername(name))[5] = 'leave-requests'
    and is_employee_self(((storage.foldername(name))[4])::uuid)
    and exists (
      select 1 from leave_requests lr
      where lr.id = ((storage.foldername(name))[6])::uuid and lr.status = 'PENDING'
    )
  );

drop policy if exists leave_attachments_delete on storage.objects;
create policy leave_attachments_delete on storage.objects for delete
  using (
    bucket_id = 'hrms-private'
    and (storage.foldername(name))[1] = 'organizations'
    and (storage.foldername(name))[3] = 'employees'
    and (storage.foldername(name))[5] = 'leave-requests'
    and (
      is_employee_self(((storage.foldername(name))[4])::uuid)
      or has_org_role(((storage.foldername(name))[2])::uuid, array['ADMIN','HR']::organization_role[])
    )
    and exists (
      select 1 from leave_requests lr
      where lr.id = ((storage.foldername(name))[6])::uuid and lr.status = 'PENDING'
    )
  );
