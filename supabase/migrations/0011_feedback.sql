

do $$ begin
  create type feedback_type as enum ('RECOGNITION','CONSTRUCTIVE','GENERAL');
exception when duplicate_object then null; end $$;

do $$ begin
  create type feedback_visibility as enum ('PUBLIC','PRIVATE','MANAGER_ONLY');
exception when duplicate_object then null; end $$;

do $$ begin
  create type feedback_status as enum ('ACTIVE','ARCHIVED');
exception when duplicate_object then null; end $$;

do $$ begin
  create type feedback_comment_status as enum ('ACTIVE','DELETED');
exception when duplicate_object then null; end $$;

create table if not exists feedback_tags (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id) on delete cascade,
  name text not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, name)
);

create table if not exists feedback_entries (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id) on delete cascade,
  from_employee_id uuid not null references employees(id) on delete cascade,
  to_employee_id uuid not null references employees(id) on delete cascade,
  feedback_type feedback_type not null,
  visibility feedback_visibility not null,
  message_body text not null,
  related_reference text,
  status feedback_status not null default 'ACTIVE',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint feedback_entries_not_self check (from_employee_id <> to_employee_id)
);

create table if not exists feedback_entry_tags (
  organization_id uuid not null references organizations(id) on delete cascade,
  feedback_entry_id uuid not null references feedback_entries(id) on delete cascade,
  tag_id uuid not null references feedback_tags(id) on delete cascade,
  primary key (feedback_entry_id, tag_id)
);

create table if not exists feedback_comments (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id) on delete cascade,
  feedback_entry_id uuid not null references feedback_entries(id) on delete cascade,
  parent_comment_id uuid references feedback_comments(id) on delete cascade,
  author_employee_id uuid not null references employees(id) on delete cascade,
  body text not null,
  status feedback_comment_status not null default 'ACTIVE',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists feedback_thanks (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id) on delete cascade,
  feedback_entry_id uuid not null references feedback_entries(id) on delete cascade,
  employee_id uuid not null references employees(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (feedback_entry_id, employee_id)
);

create table if not exists notifications (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id) on delete cascade,
  recipient_employee_id uuid not null references employees(id) on delete cascade,
  type text not null,
  entity_type text not null,
  entity_id uuid not null,
  message text not null,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_feedback_tags_org on feedback_tags(organization_id);

create index if not exists idx_feedback_entries_org on feedback_entries(organization_id);
create index if not exists idx_feedback_entries_to on feedback_entries(to_employee_id);
create index if not exists idx_feedback_entries_from on feedback_entries(from_employee_id);
create index if not exists idx_feedback_entries_feed
  on feedback_entries(organization_id, visibility, status, created_at desc);

create index if not exists idx_feedback_entry_tags_entry on feedback_entry_tags(feedback_entry_id);
create index if not exists idx_feedback_entry_tags_tag on feedback_entry_tags(tag_id);

create index if not exists idx_feedback_comments_entry on feedback_comments(feedback_entry_id);
create index if not exists idx_feedback_comments_parent on feedback_comments(parent_comment_id);

create index if not exists idx_feedback_thanks_entry on feedback_thanks(feedback_entry_id);

create index if not exists idx_notifications_recipient
  on notifications(recipient_employee_id, is_read, created_at desc);

create or replace function can_view_feedback_entry(p_entry_id uuid)
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1 from feedback_entries fe
    where fe.id = p_entry_id
      and (
        has_org_role(fe.organization_id, array['ADMIN','HR']::organization_role[])
        or is_employee_self(fe.from_employee_id)
        or is_employee_self(fe.to_employee_id)
        or (fe.visibility = 'MANAGER_ONLY' and is_employee_manager(fe.to_employee_id))
        or (fe.visibility = 'PUBLIC' and fe.status = 'ACTIVE' and is_org_member(fe.organization_id))
      )
  );
$$;

alter table feedback_tags enable row level security;
alter table feedback_entries enable row level security;
alter table feedback_entry_tags enable row level security;
alter table feedback_comments enable row level security;
alter table feedback_thanks enable row level security;
alter table notifications enable row level security;

drop policy if exists feedback_tags_select on feedback_tags;
create policy feedback_tags_select on feedback_tags for select
  using (is_org_member(organization_id));
drop policy if exists feedback_tags_modify on feedback_tags;
create policy feedback_tags_modify on feedback_tags for all
  using (has_org_role(organization_id, array['ADMIN','HR']::organization_role[]))
  with check (has_org_role(organization_id, array['ADMIN','HR']::organization_role[]));

drop policy if exists feedback_entries_select on feedback_entries;
create policy feedback_entries_select on feedback_entries for select
  using (
    has_org_role(organization_id, array['ADMIN','HR']::organization_role[])
    or is_employee_self(from_employee_id)
    or is_employee_self(to_employee_id)
    or (visibility = 'MANAGER_ONLY' and is_employee_manager(to_employee_id))
    or (visibility = 'PUBLIC' and status = 'ACTIVE' and is_org_member(organization_id))
  );

drop policy if exists feedback_entries_insert on feedback_entries;
create policy feedback_entries_insert on feedback_entries for insert
  with check (is_employee_self(from_employee_id) and is_org_member(organization_id));

drop policy if exists feedback_entries_update on feedback_entries;
create policy feedback_entries_update on feedback_entries for update
  using (
    has_org_role(organization_id, array['ADMIN','HR']::organization_role[])
    or is_employee_self(from_employee_id)
  )
  with check (
    has_org_role(organization_id, array['ADMIN','HR']::organization_role[])
    or is_employee_self(from_employee_id)
  );

drop policy if exists feedback_entry_tags_select on feedback_entry_tags;
create policy feedback_entry_tags_select on feedback_entry_tags for select
  using (can_view_feedback_entry(feedback_entry_id));

drop policy if exists feedback_entry_tags_modify on feedback_entry_tags;
create policy feedback_entry_tags_modify on feedback_entry_tags for all
  using (
    has_org_role(organization_id, array['ADMIN','HR']::organization_role[])
    or exists (
      select 1 from feedback_entries fe
      where fe.id = feedback_entry_id and is_employee_self(fe.from_employee_id)
    )
  )
  with check (
    has_org_role(organization_id, array['ADMIN','HR']::organization_role[])
    or exists (
      select 1 from feedback_entries fe
      where fe.id = feedback_entry_id and is_employee_self(fe.from_employee_id)
    )
  );

drop policy if exists feedback_comments_select on feedback_comments;
create policy feedback_comments_select on feedback_comments for select
  using (can_view_feedback_entry(feedback_entry_id));

drop policy if exists feedback_comments_insert on feedback_comments;
create policy feedback_comments_insert on feedback_comments for insert
  with check (
    is_employee_self(author_employee_id)
    and exists (
      select 1 from feedback_entries fe
      where fe.id = feedback_entry_id and fe.visibility = 'PUBLIC' and fe.status = 'ACTIVE'
    )
  );

drop policy if exists feedback_comments_update on feedback_comments;
create policy feedback_comments_update on feedback_comments for update
  using (
    has_org_role(organization_id, array['ADMIN','HR']::organization_role[])
    or is_employee_self(author_employee_id)
  )
  with check (
    has_org_role(organization_id, array['ADMIN','HR']::organization_role[])
    or is_employee_self(author_employee_id)
  );

drop policy if exists feedback_thanks_select on feedback_thanks;
create policy feedback_thanks_select on feedback_thanks for select
  using (can_view_feedback_entry(feedback_entry_id));

drop policy if exists feedback_thanks_insert on feedback_thanks;
create policy feedback_thanks_insert on feedback_thanks for insert
  with check (is_employee_self(employee_id) and can_view_feedback_entry(feedback_entry_id));

drop policy if exists feedback_thanks_delete on feedback_thanks;
create policy feedback_thanks_delete on feedback_thanks for delete
  using (is_employee_self(employee_id));

drop policy if exists notifications_select on notifications;
create policy notifications_select on notifications for select
  using (is_employee_self(recipient_employee_id));

drop policy if exists notifications_update on notifications;
create policy notifications_update on notifications for update
  using (is_employee_self(recipient_employee_id))
  with check (is_employee_self(recipient_employee_id));

do $$
declare
  t text;
begin
  for t in
    select unnest(array['feedback_tags','feedback_entries','feedback_comments'])
  loop
    execute format(
      'drop trigger if exists trg_set_updated_at on %I; create trigger trg_set_updated_at before update on %I for each row execute function set_updated_at();',
      t, t
    );
  end loop;
end $$;

create or replace function fn_create_feedback_comment(
  p_organization_id uuid,
  p_feedback_entry_id uuid,
  p_parent_comment_id uuid,
  p_body text
) returns feedback_comments
language plpgsql
security definer
set search_path = public
as $$
declare
  v_author_employee_id uuid;
  v_entry feedback_entries%rowtype;
  v_parent feedback_comments%rowtype;
  v_comment feedback_comments%rowtype;
  v_commenter_name text;
begin
  if not is_org_member(p_organization_id) then
    raise exception 'You are not a member of this organization.';
  end if;

  v_author_employee_id := current_employee_id(p_organization_id);
  if v_author_employee_id is null then
    raise exception 'No employee record is linked to your account.';
  end if;

  select * into v_entry from feedback_entries
    where id = p_feedback_entry_id and organization_id = p_organization_id;
  if not found then
    raise exception 'Feedback entry not found.';
  end if;

  if v_entry.visibility <> 'PUBLIC' or v_entry.status <> 'ACTIVE' then
    raise exception 'Comments are only available on public, active feedback.';
  end if;

  if p_parent_comment_id is not null then
    select * into v_parent from feedback_comments
      where id = p_parent_comment_id and feedback_entry_id = p_feedback_entry_id;
    if not found then
      raise exception 'The comment you are replying to could not be found.';
    end if;
    if v_parent.parent_comment_id is not null then
      raise exception 'Replies can only be one level deep.';
    end if;
  end if;

  insert into feedback_comments (organization_id, feedback_entry_id, parent_comment_id, author_employee_id, body)
    values (p_organization_id, p_feedback_entry_id, p_parent_comment_id, v_author_employee_id, p_body)
    returning * into v_comment;

  select (first_name || ' ' || last_name) into v_commenter_name
    from employees where id = v_author_employee_id;

  if v_entry.to_employee_id <> v_author_employee_id then
    insert into notifications (organization_id, recipient_employee_id, type, entity_type, entity_id, message)
    values (p_organization_id, v_entry.to_employee_id, 'feedback_comment', 'feedback_entry', p_feedback_entry_id,
      coalesce(v_commenter_name, 'Someone') || ' commented on feedback you received.');
  end if;

  if v_entry.from_employee_id <> v_author_employee_id then
    insert into notifications (organization_id, recipient_employee_id, type, entity_type, entity_id, message)
    values (p_organization_id, v_entry.from_employee_id, 'feedback_comment', 'feedback_entry', p_feedback_entry_id,
      coalesce(v_commenter_name, 'Someone') || ' commented on feedback you gave.');
  end if;

  return v_comment;
end;
$$;

create or replace function fn_feedback_engagement(p_entry_ids uuid[], p_viewer_employee_id uuid)
returns table(feedback_entry_id uuid, comment_count bigint, thanks_count bigint, thanked_by_viewer boolean)
language sql
security definer
set search_path = public
stable
as $$
  select
    e.id as feedback_entry_id,
    coalesce(c.comment_count, 0) as comment_count,
    coalesce(t.thanks_count, 0) as thanks_count,
    coalesce(t2.thanked, false) as thanked_by_viewer
  from unnest(p_entry_ids) as e(id)
  left join (
    select feedback_entry_id, count(*) as comment_count
    from feedback_comments
    where status = 'ACTIVE' and feedback_entry_id = any(p_entry_ids)
    group by feedback_entry_id
  ) c on c.feedback_entry_id = e.id
  left join (
    select feedback_entry_id, count(*) as thanks_count
    from feedback_thanks
    where feedback_entry_id = any(p_entry_ids)
    group by feedback_entry_id
  ) t on t.feedback_entry_id = e.id
  left join (
    select feedback_entry_id, true as thanked
    from feedback_thanks
    where employee_id = p_viewer_employee_id and feedback_entry_id = any(p_entry_ids)
  ) t2 on t2.feedback_entry_id = e.id;
$$;

create or replace function fn_feedback_volume_by_type(p_organization_id uuid)
returns table(feedback_type feedback_type, entry_count bigint)
language sql
security definer
set search_path = public
stable
as $$
  select feedback_type, count(*)
  from feedback_entries
  where organization_id = p_organization_id and status = 'ACTIVE'
  group by feedback_type;
$$;

create or replace function fn_feedback_tag_distribution(p_organization_id uuid)
returns table(tag_id uuid, tag_name text, usage_count bigint)
language sql
security definer
set search_path = public
stable
as $$
  select t.id, t.name, count(et.feedback_entry_id)
  from feedback_tags t
  join feedback_entry_tags et on et.tag_id = t.id
  join feedback_entries fe on fe.id = et.feedback_entry_id and fe.status = 'ACTIVE'
  where t.organization_id = p_organization_id
  group by t.id, t.name
  order by count(et.feedback_entry_id) desc;
$$;

create or replace function fn_feedback_top_recognized(p_organization_id uuid, p_limit int default 5)
returns table(employee_id uuid, recognition_count bigint)
language sql
security definer
set search_path = public
stable
as $$
  select to_employee_id, count(*)
  from feedback_entries
  where organization_id = p_organization_id
    and status = 'ACTIVE'
    and feedback_type = 'RECOGNITION'
  group by to_employee_id
  order by count(*) desc
  limit p_limit;
$$;
