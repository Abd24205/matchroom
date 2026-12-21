import Link from "next/link";
import { supabase, MATCH_SELECT, Match } from "@/lib/supabase";

export const revalidate = 30;

const live = (s: string) => s === "IN_PLAY" || s === "PAUSED";

export default async function Home() {
  const { data, error } = await supabase
    .from("matches").select(MATCH_SELECT)
    .order("kickoff", { ascending: true }).limit(60);

  if (error) return <p className="empty">Couldn't load matches: {error.message}</p>;
  const matches = (data ?? []) as unknown as Match[];
  if (!matches.length) return <p className="empty">No matches yet. Run the ingest script, then refresh.</p>;

  return (
    <ul className="fixtures">
      {matches.map((m) => (
        <li key={m.id}>
          <Link href={`/match/${m.id}`} className="row">
            <span className="when">
              {live(m.status) ? <b className="live">Live</b> : new Date(m.kickoff).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}
            </span>
            <span className="home">{m.home?.short_name ?? m.home?.name}</span>
            <span className="score">{m.home_score ?? "–"} : {m.away_score ?? "–"}</span>
            <span className="away">{m.away?.short_name ?? m.away?.name}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
