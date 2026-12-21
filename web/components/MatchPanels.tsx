import "./panels.css";

export type MatchEvent = { id: number; minute: number; extra_minute: number | null; type: string; side: "home" | "away"; player: string | null; detail: string | null };
export type MatchStat = { stat: string; home: number | null; away: number | null };

const ICON: Record<string, string> = { goal: "⚽", yellow: "🟨", red: "🟥", sub: "🔁" };
const LABEL: Record<string, string> = { possession: "Possession %", shots: "Shots", shots_on_target: "On target", corners: "Corners", fouls: "Fouls" };
const ORDER = Object.keys(LABEL);

export function Timeline({ events }: { events: MatchEvent[] }) {
  if (!events.length) return <p className="empty">No events recorded for this match yet.</p>;
  return (
    <ul className="tl">
      {events.map((e) => {
        const text = `${ICON[e.type] ?? "•"} ${e.player ?? e.type}`;
        const cls = e.type === "goal" ? "goal" : "";
        return (
          <li key={e.id}>
            <span className={`h ${cls}`}>{e.side === "home" ? text : ""}</span>
            <span className="min">{e.minute}{e.extra_minute ? `+${e.extra_minute}` : ""}'</span>
            <span className={`a ${cls}`}>{e.side === "away" ? text : ""}</span>
          </li>
        );
      })}
    </ul>
  );
}

export function Stats({ stats }: { stats: MatchStat[] }) {
  if (!stats.length) return <p className="empty">No stats recorded for this match yet.</p>;
  const rows = [...stats].sort((x, y) => ORDER.indexOf(x.stat) - ORDER.indexOf(y.stat));
  return (
    <div>
      {rows.map((s) => {
        const h = Number(s.home ?? 0), a = Number(s.away ?? 0), t = h + a || 1;
        return (
          <div className="stat" key={s.stat}>
            <div className="nums"><span>{h}</span><span className="name">{LABEL[s.stat] ?? s.stat}</span><span>{a}</span></div>
            <div className="bar"><i className="hb" style={{ width: `${(h / t) * 100}%` }} /><i className="ab" style={{ width: `${(a / t) * 100}%` }} /></div>
          </div>
        );
      })}
    </div>
  );
}
