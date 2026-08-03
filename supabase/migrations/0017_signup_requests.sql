

do $$ begin
  create type signup_request_status as enum ('PENDING', 'APPROVED', 'REJECTED');
exception when duplicate_object then null; end $$;

create table if not exists signup_requests (
  id uuid primary key default gen_random_uuid(),
  organization_name text not null,
  requester_first_name text not null,
  requester_last_name text not null,
  requester_email text not null,
  status signup_request_status not null default 'PENDING',
  reviewed_at timestamptz,
  reviewed_by uuid references platform_owners(id) on delete set null,
  resulting_setup_invitation_id uuid references setup_invitations(id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists idx_signup_requests_status_created on signup_requests(status, created_at desc);

create index if not exists idx_signup_requests_email_created on signup_requests(requester_email, created_at desc);

alter table signup_requests enable row level security;

