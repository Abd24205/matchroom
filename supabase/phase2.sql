create table match_events (
  id bigint generated always as identity primary key,
  match_id bigint references matches(id) on delete cascade,
  minute int not null,
  extra_minute int,
  type text not null,                         -- goal, yellow, red, sub
  side text not null check (side in ('home','away')),
  player text,
  detail text
);
create index on match_events (match_id, minute);

create table match_stats (
  match_id bigint references matches(id) on delete cascade,
  stat text not null,                         -- possession, shots, shots_on_target, corners, fouls
  home numeric,
  away numeric,
  primary key (match_id, stat)
);

alter table match_events enable row level security;
alter table match_stats enable row level security;
create policy "read events" on match_events for select using (true);
create policy "read stats" on match_stats for select using (true);

grant select on match_events, match_stats to anon, authenticated;
grant all on match_events, match_stats to service_role;
grant all on all sequences in schema public to service_role;
