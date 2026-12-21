-- Remove the fragile trigger on the signup table
drop trigger if exists on_auth_user_created on auth.users;
drop function if exists handle_new_user();

-- Create the profile on a user's first message instead
create or replace function messages_before_insert() returns trigger language plpgsql security definer set search_path = public as $$
begin
  new.user_id := auth.uid();
  if new.user_id is null then raise exception 'Please log in to chat'; end if;
  if (select count(*) from messages where user_id = new.user_id and created_at > now() - interval '10 seconds') >= 3 then
    raise exception 'Slow down a little';
  end if;
  new.body := btrim(new.body);
  insert into profiles (id, display_name)
  values (new.user_id, 'Fan' || (floor(random() * 9000) + 1000)::int)
  on conflict do nothing;
  select display_name into new.author from profiles where id = new.user_id;
  return new;
end $$;
