

create table if not exists platform_owners (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  created_at timestamptz not null default now()
);

alter table platform_owners enable row level security;

drop policy if exists platform_owners_self_select on platform_owners;
create policy platform_owners_self_select on platform_owners for select
  using (id = auth.uid());
