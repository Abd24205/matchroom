import Link from "next/link";
import { supabase } from "@/lib/supabase";
import AutoRefresh from "@/components/AutoRefresh";
import "@/components/home.css";

export const dynamic = "force-dynamic";

const LEAGUES: Record<string, string> = { PL: "Premier League", PD: "La Liga", SA: "Serie A", BL1: "Bundesliga", FL1: "Ligue 1", CL: "Champions League" };
const PENDING = ["SCHEDULED", "TIMED", "IN_PLAY", "PAUSED"];
const isLive = (s: string) => s === "IN_PLAY" || s === "PAUSED";

type T = { name: string; short_name: string | null; crest_url: string | null };
type Row = { id: number; kickoff: string; status: string; matchday: number | null; home_score: number | null; away_score: number | null; home: T | null; away: T | null };

const SELECT =
  "id, kickoff, status, matchday, home_score, away_score, " +
  "home:teams!matches_home_team_id_fkey(name, short_name, crest_url), away:teams!matches_away_team_id_fkey(name, short_name, crest_url)";

const dayFmt = new Intl.DateTimeFormat("en-IN", { weekday: "short", day: "numeric", month: "short", timeZone: "Asia/Kolkata" });
const timeFmt = new Intl.DateTimeFormat("en-IN", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Kolkata" });

function Crest({ t }: { t: T | null }) {
  // eslint-disable-next-line @next/next/no-img-element
  return t?.crest_url ? <img src={t.crest_url} alt="" width={22} height={22} /> : <i className="nocrest" />;
}

export default async function Home({ searchParams }: { searchParams: { comp?: string; md?: string; f?: string } }) {
  const have = (
    await Promise.all(
      Object.keys(LEAGUES).map(async (c) => {
        const { data } = await supabase.from("matches").select("id").eq("competition", c).limit(1);
        return data?.length ? c : null;
      })
    )
  ).filter(Boolean) as string[];
  if (!have.length) return <p className="empty">No matches yet. Run the ingest script, then refresh.</p>;
  const comp = have.includes(searchParams.comp ?? "") ? searchParams.comp! : have[0];

  const { data: days } = await supabase.from("matches").select("matchday, status, kickoff").eq("competition", comp).order("kickoff").limit(1000);
  const list = (days ?? []) as { matchday: number | null; status: string; kickoff: string }[];
  const mds = [...new Set(list.map((d) => d.matchday ?? 0))].sort((a, b) => a - b);
  const current = (list.find((d) => PENDING.includes(d.status)) ?? list[list.length - 1])?.matchday ?? 0;
  const md = searchParams.md != null && mds.includes(Number(searchParams.md)) ? Number(searchParams.md) : current;
  const f = ["live", "upcoming", "finished"].includes(searchParams.f ?? "") ? searchParams.f! : "all";

  let q = supabase.from("matches").select(SELECT).eq("competition", comp).order("kickoff");
  if (f === "live") q = q.in("status", ["IN_PLAY", "PAUSED"]);
  else {
    q = md === 0 ? q.is("matchday", null) : q.eq("matchday", md);
    if (f === "upcoming") q = q.in("status", ["SCHEDULED", "TIMED"]);
    if (f === "finished") q = q.eq("status", "FINISHED");
  }
  const { data } = await q;
  const matches = (data ?? []) as unknown as Row[];

  const href = (o: { comp?: string; md?: number; f?: string }) => {
    const p = new URLSearchParams({ comp: o.comp ?? comp });
    if (o.md != null) p.set("md", String(o.md));
    if (o.f && o.f !== "all") p.set("f", o.f);
    return `/?${p.toString()}`;
  };
  const i = mds.indexOf(md);
  const prev = i > 0 ? mds[i - 1] : null, next = i >= 0 && i < mds.length - 1 ? mds[i + 1] : null;
  const mdLabel = (n: number) => (n === 0 ? "Knockout stage" : `Matchday ${n}`);

  const groups: { day: string; rows: Row[] }[] = [];
  for (const m of matches) {
    const day = dayFmt.format(new Date(m.kickoff));
    const g = groups[groups.length - 1];
    if (g && g.day === day) g.rows.push(m); else groups.push({ day, rows: [m] });
  }

  return (
    <>
      {matches.some((m) => isLive(m.status)) && <AutoRefresh seconds={30} />}
      <nav className="leagues">
        {have.map((c) => <Link key={c} href={href({ comp: c })} className={c === comp ? "on" : ""}>{LEAGUES[c]}</Link>)}
      </nav>

      <div className="chips">
        {(["all", "live", "upcoming", "finished"] as const).map((k) => (
          <Link key={k} href={href({ md, f: k })} className={f === k ? "on" : ""}>{k[0].toUpperCase() + k.slice(1)}</Link>
        ))}
      </div>

      {f !== "live" && (
        <div className="mdnav">
          {prev != null ? <Link href={href({ md: prev, f })}>‹ Prev</Link> : <span className="off">‹ Prev</span>}
          <h1>{mdLabel(md)}</h1>
          {next != null ? <Link href={href({ md: next, f })}>Next ›</Link> : <span className="off">Next ›</span>}
        </div>
      )}

      {matches.length === 0 && <p className="empty">{f === "live" ? "No live matches right now." : "No matches for this filter."}</p>}
      {groups.map((g) => (
        <div key={g.day}>
          <p className="dayhdr">{g.day}</p>
          {g.rows.map((m) => (
            <Link key={m.id} href={`/match/${m.id}`} className="mrow">
              <span className="status">{isLive(m.status) ? <b className="live">LIVE</b> : m.status === "FINISHED" ? "FT" : ["SCHEDULED", "TIMED"].includes(m.status) ? timeFmt.format(new Date(m.kickoff)) : m.status.toLowerCase()}</span>
              <span className="hm"><span>{m.home?.short_name ?? m.home?.name}</span><Crest t={m.home} /></span>
              <span className="sc">{m.home_score ?? "–"} : {m.away_score ?? "–"}</span>
              <span className="aw"><Crest t={m.away} /><span>{m.away?.short_name ?? m.away?.name}</span></span>
            </Link>
          ))}
        </div>
      ))}
      <p className="tz">Times shown in IST.</p>
    </>
  );
}
