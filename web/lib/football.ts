export type CompMatch = { id: number; kickoff: string; home_team_id: number; away_team_id: number; home_score: number | null; away_score: number | null };
export type TeamInfo = { id: number; name: string; short_name: string | null };
export type TableRow = { id: number; name: string; played: number; won: number; drawn: number; lost: number; gf: number; ga: number; gd: number; pts: number };
export type FormItem = { result: "W" | "D" | "L"; opp: string; score: string; home: boolean };
export type H2HGame = { id: number; kickoff: string; home: string; away: string; score: string };

const label = (t?: TeamInfo) => t?.short_name ?? t?.name ?? "?";

// League table computed from finished matches we already store (no extra API calls)
export function computeTable(ms: CompMatch[], teams: Map<number, TeamInfo>): TableRow[] {
  const t = new Map<number, TableRow>();
  const row = (id: number) => {
    let r = t.get(id);
    if (!r) { r = { id, name: label(teams.get(id)), played: 0, won: 0, drawn: 0, lost: 0, gf: 0, ga: 0, gd: 0, pts: 0 }; t.set(id, r); }
    return r;
  };
  for (const m of ms) {
    if (m.home_score == null || m.away_score == null) continue;
    const h = row(m.home_team_id), a = row(m.away_team_id);
    h.played++; a.played++;
    h.gf += m.home_score; h.ga += m.away_score; a.gf += m.away_score; a.ga += m.home_score;
    if (m.home_score > m.away_score) { h.won++; h.pts += 3; a.lost++; }
    else if (m.home_score < m.away_score) { a.won++; a.pts += 3; h.lost++; }
    else { h.drawn++; a.drawn++; h.pts++; a.pts++; }
  }
  const rows = [...t.values()];
  rows.forEach((r) => (r.gd = r.gf - r.ga));
  return rows.sort((x, y) => y.pts - x.pts || y.gd - x.gd || y.gf - x.gf || x.name.localeCompare(y.name));
}

export function teamForm(ms: CompMatch[], teamId: number, before: string, teams: Map<number, TeamInfo>, n = 5): FormItem[] {
  return ms
    .filter((m) => (m.home_team_id === teamId || m.away_team_id === teamId) && m.home_score != null && m.away_score != null && m.kickoff < before)
    .sort((a, b) => b.kickoff.localeCompare(a.kickoff))
    .slice(0, n)
    .map((m) => {
      const home = m.home_team_id === teamId;
      const gf = (home ? m.home_score : m.away_score)!, ga = (home ? m.away_score : m.home_score)!;
      return { result: gf > ga ? "W" : gf < ga ? "L" : "D", opp: label(teams.get(home ? m.away_team_id : m.home_team_id)), score: `${gf}-${ga}`, home } as FormItem;
    });
}

export function headToHead(ms: CompMatch[], a: number, b: number, excludeId: number, teams: Map<number, TeamInfo>) {
  const games = ms
    .filter((m) => m.id !== excludeId && m.home_score != null && m.away_score != null &&
      ((m.home_team_id === a && m.away_team_id === b) || (m.home_team_id === b && m.away_team_id === a)))
    .sort((x, y) => y.kickoff.localeCompare(x.kickoff));
  let aWins = 0, bWins = 0, draws = 0;
  for (const m of games) {
    const aGoals = m.home_team_id === a ? m.home_score! : m.away_score!;
    const bGoals = m.home_team_id === a ? m.away_score! : m.home_score!;
    if (aGoals > bGoals) aWins++; else if (aGoals < bGoals) bWins++; else draws++;
  }
  const list: H2HGame[] = games.map((m) => ({ id: m.id, kickoff: m.kickoff, home: label(teams.get(m.home_team_id)), away: label(teams.get(m.away_team_id)), score: `${m.home_score}-${m.away_score}` }));
  return { aWins, bWins, draws, games: list };
}
