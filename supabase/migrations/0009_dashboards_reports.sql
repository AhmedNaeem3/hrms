

create or replace function fn_headcount_by_department(p_organization_id uuid)
returns table (department_id uuid, department_name text, employee_count bigint)
language sql
stable
as $$
  select d.id, d.name, count(e.id)
  from departments d
  left join employees e
    on e.department_id = d.id
    and e.organization_id = p_organization_id
    and e.deleted_at is null
    and e.employment_status = 'ACTIVE'
  where d.organization_id = p_organization_id
  group by d.id, d.name
  order by d.name;
$$;

create or replace function fn_headcount_by_location(p_organization_id uuid)
returns table (location_id uuid, location_name text, employee_count bigint)
language sql
stable
as $$
  select l.id, l.name, count(e.id)
  from locations l
  left join employees e
    on e.location_id = l.id
    and e.organization_id = p_organization_id
    and e.deleted_at is null
    and e.employment_status = 'ACTIVE'
  where l.organization_id = p_organization_id
  group by l.id, l.name
  order by l.name;
$$;

create or replace function fn_attendance_summary(
  p_organization_id uuid,
  p_date_from date,
  p_date_to date,
  p_employee_ids uuid[] default null
)
returns table (employee_id uuid, days_present bigint, total_minutes bigint)
language sql
stable
as $$
  select a.employee_id, count(distinct a.attendance_date), coalesce(sum(a.total_minutes), 0)
  from attendance_entries a
  where a.organization_id = p_organization_id
    and a.attendance_date >= p_date_from
    and a.attendance_date <= p_date_to
    and (p_employee_ids is null or a.employee_id = any(p_employee_ids))
  group by a.employee_id;
$$;
