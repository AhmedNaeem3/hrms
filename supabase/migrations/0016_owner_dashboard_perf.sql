

create index if not exists idx_employees_org_not_deleted on employees(organization_id) where deleted_at is null;

create index if not exists idx_org_memberships_org_status_role on organization_memberships(organization_id, status, role);

create index if not exists idx_org_memberships_status_role on organization_memberships(status, role);

create index if not exists idx_organizations_created_at on organizations(created_at desc);

create or replace function fn_owner_organizations_overview(p_limit int, p_offset int)
returns table (
  id uuid,
  name text,
  slug text,
  created_at timestamptz,
  employee_count bigint,
  admin_count bigint,
  total_count bigint,
  total_employees bigint,
  total_admins bigint
)
language sql
stable
as $$
  with totals as (
    select
      (select count(*) from employees where deleted_at is null) as total_employees,
      (select count(*) from organization_memberships where status = 'ACTIVE' and role = 'ADMIN') as total_admins
  )
  select
    o.id,
    o.name,
    o.slug,
    o.created_at,
    (select count(*) from employees e where e.organization_id = o.id and e.deleted_at is null) as employee_count,
    (select count(*) from organization_memberships m
       where m.organization_id = o.id and m.status = 'ACTIVE' and m.role = 'ADMIN') as admin_count,
    count(*) over() as total_count,
    totals.total_employees,
    totals.total_admins
  from organizations o, totals
  order by o.created_at desc
  limit p_limit offset p_offset;
$$;
