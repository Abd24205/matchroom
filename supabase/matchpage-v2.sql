-- Fan vote: "Who will win?"
create table match_votes (
  match_id bigint references matches(id) on delete cascade,
  user_id uuid references auth.users(id) on delete cascade,
  choice text not null check (choice in ('home','draw','away')),
  created_at timestamptz default now(),
  primary key (match_id, user_id)
);
alter table match_votes enable row level security;
create policy "read own vote" on match_votes for select to authenticated using (user_id = auth.uid());
grant select on match_votes to authenticated;
grant all on match_votes to service_role;

create function cast_vote(p_match bigint, p_choice text) returns void
language plpgsql security definer set search_path = public as $$
declare st text;
begin
  if auth.uid() is null then raise exception 'Please log in to vote'; end if;
  select status into st from matches where id = p_match;
  if st is null then raise exception 'Match not found'; end if;
  if st not in ('SCHEDULED', 'TIMED') then raise exception 'Voting closed: the match has started'; end if;
  insert into match_votes (match_id, user_id, choice) values (p_match, auth.uid(), p_choice)
  on conflict (match_id, user_id) do update set choice = excluded.choice;
end $$;

create function vote_counts(p_match bigint) returns table (vh bigint, vd bigint, va bigint)
language sql security definer stable set search_path = public as $$
  select count(*) filter (where choice = 'home'),
         count(*) filter (where choice = 'draw'),
         count(*) filter (where choice = 'away')
  from match_votes where match_id = p_match;
$$;

grant execute on function cast_vote(bigint, text) to authenticated;
grant execute on function vote_counts(bigint) to anon, authenticated;
