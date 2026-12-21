import { notFound } from "next/navigation";
import { supabase, MATCH_SELECT, Match } from "@/lib/supabase";
import { Stats, Timeline, MatchEvent, MatchStat } from "@/components/MatchPanels";
import Rooms from "@/components/Rooms";

export const revalidate = 30;

export default async function MatchPage({ params }: { params: { id: string } }) {
  const { data } = await supabase.from("matches").select(MATCH_SELECT).eq("id", params.id).single();
  if (!data) notFound();
  const m = data as unknown as Match;

  const [ev, st] = await Promise.all([
    supabase.from("match_events").select("*").eq("match_id", m.id).order("minute").order("extra_minute", { nullsFirst: true }),
    supabase.from("match_stats").select("stat, home, away").eq("match_id", m.id),
  ]);

  return (
    <section className="match">
      <p className="meta">{m.competition} · Matchday {m.matchday} · {m.status.replace("_", " ").toLowerCase()}</p>
      <div className="scoreboard">
        <span className="team">{m.home?.name}</span>
        <span className="big">{m.home_score ?? "–"}<i>:</i>{m.away_score ?? "–"}</span>
        <span className="team">{m.away?.name}</span>
      </div>
      <div className="panels">
        <div className="panel"><h2>Stats</h2><Stats stats={(st.data ?? []) as MatchStat[]} /></div>
        <div className="panel"><h2>Timeline</h2><Timeline events={(ev.data ?? []) as MatchEvent[]} /></div>
      </div>
      <div className="panel" style={{ marginTop: "1rem" }}><h2>Room</h2><Rooms matchId={m.id} /></div>
    </section>
  );
}
