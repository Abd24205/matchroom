-- Profiles: anonymous-style display names (no email exposed)
create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null
);

create function handle_new_user() returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, display_name)
  values (new.id, 'Fan' || (floor(random() * 9000) + 1000)::int)
  on conflict do nothing;
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function handle_new_user();

-- Messages: author name, login required, rate limit (3 msgs / 10s)
alter table messages add column author text;

create function messages_before_insert() returns trigger language plpgsql security definer set search_path = public as $$
begin
  new.user_id := auth.uid();
  if new.user_id is null then raise exception 'Please log in to chat'; end if;
  if (select count(*) from messages where user_id = new.user_id and created_at > now() - interval '10 seconds') >= 3 then
    raise exception 'Slow down a little';
  end if;
  new.body := btrim(new.body);
  select display_name into new.author from profiles where id = new.user_id;
  return new;
end $$;
create trigger messages_bi before insert on messages
  for each row execute function messages_before_insert();

-- One public room per match, created on first visit
create unique index rooms_one_public_per_match on rooms (match_id) where not is_private;

create function get_public_room(p_match bigint) returns uuid language plpgsql security definer set search_path = public as $$
declare rid uuid;
begin
  select id into rid from rooms where match_id = p_match and not is_private limit 1;
  if rid is null then
    insert into rooms (match_id, is_private) values (p_match, false)
    on conflict (match_id) where not is_private do nothing
    returning id into rid;
    if rid is null then
      select id into rid from rooms where match_id = p_match and not is_private limit 1;
    end if;
  end if;
  return rid;
end $$;

-- Security
alter table profiles enable row level security;
alter table rooms enable row level security;
alter table messages enable row level security;

create policy "read profiles" on profiles for select using (true);
create policy "read public rooms" on rooms for select using (not is_private);
create policy "read public messages" on messages for select
  using (exists (select 1 from rooms r where r.id = room_id and not r.is_private));
create policy "post in public rooms" on messages for insert to authenticated
  with check (exists (select 1 from rooms r where r.id = room_id and not r.is_private));

grant select on profiles, rooms, messages to anon, authenticated;
grant insert on messages to authenticated;
grant execute on function get_public_room(bigint) to anon, authenticated;
grant all on profiles, rooms, messages to service_role;

alter publication supabase_realtime add table messages;
