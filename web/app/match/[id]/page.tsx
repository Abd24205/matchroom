import { notFound } from "next/navigation";
import { supabase, MATCH_SELECT, Match } from "@/lib/supabase";
import { Stats, Timeline, MatchEvent, MatchStat } from "@/components/MatchPanels";
import Rooms from "@/components/Rooms";
import MatchTabs, { Tab } from "@/components/MatchTabs";
import AutoRefresh from "@/components/AutoRefresh";
import FanVote from "@/components/FanVote";
import { FormBlock, H2HBlock, LeagueTable } from "@/components/Preview";
import { CompMatch, TeamInfo, computeTable, headToHead, teamForm } from "@/lib/football";

export const revalidate = 30;

export default async function MatchPage({ params }: { params: { id: string } }) {
  const { data } = await supabase.from("matches").select(MATCH_SELECT).eq("id", params.id).single();
  if (!data) notFound();
  const m = data as unknown as Match;

  const [ev, st, comp, tm] = await Promise.all([
    supabase.from("match_events").select("*").eq("match_id", m.id).order("minute").order("extra_minute", { nullsFirst: true }),
    supabase.from("match_stats").select("stat, home, away").eq("match_id", m.id),
    supabase.from("matches").select("id, kickoff, home_team_id, away_team_id, home_score, away_score").eq("competition", m.competition).eq("status", "FINISHED").limit(1000),
    supabase.from("teams").select("id, name, short_name"),
  ]);
  const events = (ev.data ?? []) as MatchEvent[];
  const stats = (st.data ?? []) as MatchStat[];
  const played = (comp.data ?? []) as CompMatch[];
  const teams = new Map<number, TeamInfo>(((tm.data ?? []) as TeamInfo[]).map((t) => [t.id, t]));

  const homeName = m.home?.short_name ?? m.home?.name ?? "Home";
  const awayName = m.away?.short_name ?? m.away?.name ?? "Away";
  const hid = m.home?.id ?? 0, aid = m.away?.id ?? 0;
  const open = m.status === "SCHEDULED" || m.status === "TIMED";
  const table = computeTable(played, teams);
  const h2h = headToHead(played, hid, aid, m.id, teams);

  const tabs: Tab[] = [
    {
      id: "facts", label: "Facts", content: (
        <>
          <div className="panels">
            <div className="panel"><h2>Top stats</h2><Stats stats={stats} limit={3} /></div>
            <div className="panel"><h2>Events</h2><Timeline events={events} /></div>
          </div>
          <div className="panel gap"><h2>Who will win?</h2><FanVote matchId={m.id} open={open} home={homeName} away={awayName} /></div>
          <div className="panel gap"><h2>Form (last 5)</h2>
            <FormBlock rows={[{ name: homeName, form: teamForm(played, hid, m.kickoff, teams) }, { name: awayName, form: teamForm(played, aid, m.kickoff, teams) }]} />
          </div>
        </>
      ),
    },
    { id: "chat", label: "Chat", content: <div className="panel"><h2>Room</h2><Rooms matchId={m.id} /></div> },
    { id: "stats", label: "Stats", content: <div className="panel"><h2>All stats</h2><Stats stats={stats} /></div> },
    ...(m.competition === "CL" ? [] : [{ id: "table", label: "Table", content: <div className="panel"><h2>{m.competition} table</h2><LeagueTable rows={table} highlight={[hid, aid]} /></div> }]),
    { id: "h2h", label: "H2H", content: <div className="panel"><h2>Head-to-head</h2><H2HBlock aName={homeName} bName={awayName} rec={h2h} /></div> },
  ];

  return (
    <section className="match">
      <p className="meta">{m.competition} · Matchday {m.matchday} · {m.status.replace("_", " ").toLowerCase()}</p>
      <div className="scoreboard">
        <span className="team">{m.home?.name}</span>
        <span className="big">{m.home_score ?? "–"}<i>:</i>{m.away_score ?? "–"}</span>
        <span className="team">{m.away?.name}</span>
      </div>
      <MatchTabs tabs={tabs} />
      {(m.status === "IN_PLAY" || m.status === "PAUSED") && <AutoRefresh seconds={30} />}
    </section>
  );
}
