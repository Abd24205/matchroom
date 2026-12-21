create table teams (
  id bigint primary key,
  name text not null,
  short_name text,
  crest_url text
);

create table matches (
  id bigint primary key,
  competition text not null,
  matchday int,
  kickoff timestamptz not null,
  status text not null,            -- SCHEDULED, TIMED, IN_PLAY, PAUSED, FINISHED
  home_team_id bigint references teams(id),
  away_team_id bigint references teams(id),
  home_score int,
  away_score int,
  updated_at timestamptz default now()
);
create index on matches (kickoff);

-- Phase 3+: chat, private rooms, predictions
create table rooms (
  id uuid primary key default gen_random_uuid(),
  match_id bigint references matches(id) on delete cascade,
  is_private boolean default false,
  invite_code text unique,
  created_by uuid references auth.users(id),
  created_at timestamptz default now()
);

create table messages (
  id uuid primary key default gen_random_uuid(),
  room_id uuid references rooms(id) on delete cascade,
  user_id uuid references auth.users(id),
  body text not null check (char_length(body) <= 500),
  pin_minute int,                  -- optional: ties comment to a match minute
  pin_stat text,                   -- optional: ties comment to a stat (e.g. 'xg')
  created_at timestamptz default now()
);
create index on messages (room_id, created_at);

create table predictions (
  id uuid primary key default gen_random_uuid(),
  match_id bigint references matches(id) on delete cascade,
  user_id uuid references auth.users(id),
  home_score int not null,
  away_score int not null,
  first_scorer text,
  created_at timestamptz default now(),
  unique (match_id, user_id)
);

-- Public read for Phase 1
alter table teams enable row level security;
alter table matches enable row level security;
create policy "read teams" on teams for select using (true);
create policy "read matches" on matches for select using (true);
