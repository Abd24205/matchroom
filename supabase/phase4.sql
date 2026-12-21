alter table rooms add column name text;

create table room_members (
  room_id uuid references rooms(id) on delete cascade,
  user_id uuid references auth.users(id) on delete cascade,
  joined_at timestamptz default now(),
  primary key (room_id, user_id)
);
alter table room_members enable row level security;
create policy "read own memberships" on room_members for select to authenticated using (user_id = auth.uid());

-- Members can see their private rooms, read messages, and post
create policy "read my private rooms" on rooms for select to authenticated
  using (is_private and exists (select 1 from room_members m where m.room_id = rooms.id and m.user_id = auth.uid()));
create policy "read member messages" on messages for select to authenticated
  using (exists (select 1 from room_members m where m.room_id = messages.room_id and m.user_id = auth.uid()));
create policy "post in member rooms" on messages for insert to authenticated
  with check (exists (select 1 from room_members m where m.room_id = messages.room_id and m.user_id = auth.uid()));

create function create_private_room(p_match bigint, p_name text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare rid uuid; c text;
begin
  if auth.uid() is null then raise exception 'Please log in'; end if;
  c := upper(substr(md5(random()::text || clock_timestamp()::text), 1, 8));
  insert into rooms (match_id, is_private, invite_code, created_by, name)
  values (p_match, true, c, auth.uid(), left(btrim(coalesce(nullif(p_name, ''), 'Private room')), 40))
  returning id into rid;
  insert into room_members (room_id, user_id) values (rid, auth.uid());
  return jsonb_build_object('id', rid, 'code', c);
end $$;

create function join_room_by_code(p_code text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare rid uuid; mid bigint;
begin
  if auth.uid() is null then raise exception 'Please log in'; end if;
  select id, match_id into rid, mid from rooms where is_private and invite_code = upper(btrim(p_code));
  if rid is null then raise exception 'Invalid invite code'; end if;
  insert into room_members (room_id, user_id) values (rid, auth.uid()) on conflict do nothing;
  return jsonb_build_object('id', rid, 'match_id', mid);
end $$;

grant select on room_members to authenticated;
grant all on room_members to service_role;
grant execute on function create_private_room(bigint, text), join_room_by_code(text) to authenticated;
