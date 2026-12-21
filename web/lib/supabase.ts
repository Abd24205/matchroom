import { createClient } from "@supabase/supabase-js";

export const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

export type Team = { id: number; name: string; short_name: string | null; crest_url: string | null };
export type Match = {
  id: number; competition: string; matchday: number | null; kickoff: string; status: string;
  home_score: number | null; away_score: number | null;
  home: Team | null; away: Team | null;
};

export const MATCH_SELECT =
  "id, competition, matchday, kickoff, status, home_score, away_score, " +
  "home:teams!matches_home_team_id_fkey(*), away:teams!matches_away_team_id_fkey(*)";
