-- Indexes for queries that run on every authenticated page load
-- (resolving "who am I" via employees.user_id, and active membership lookup by user).

create index if not exists idx_employees_org_user_not_deleted
  on employees(organization_id, user_id)
  where deleted_at is null;

create index if not exists idx_org_memberships_user_status
  on organization_memberships(user_id, status);
