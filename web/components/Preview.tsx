import "./matchpage.css";
import { FormItem, H2HGame, TableRow } from "@/lib/football";

export function FormBlock({ rows }: { rows: { name: string; form: FormItem[] }[] }) {
  return (
    <div>
      {rows.map((r) => (
        <div className="formrow" key={r.name}>
          <b>{r.name}</b>
          {r.form.length === 0 && <span className="empty">No earlier results</span>}
          {r.form.map((f, i) => <span key={i} className={`chip-r ${f.result}`} title={`${f.home ? "vs" : "at"} ${f.opp} ${f.score}`}>{f.result}</span>)}
        </div>
      ))}
    </div>
  );
}

export function H2HBlock({ aName, bName, rec }: { aName: string; bName: string; rec: { aWins: number; draws: number; bWins: number; games: H2HGame[] } }) {
  return (
    <div>
      <div className="h2hrec">
        <div><span className="n">{rec.aWins}</span>{aName} wins</div>
        <div><span className="n">{rec.draws}</span>Draws</div>
        <div><span className="n">{rec.bWins}</span>{bName} wins</div>
      </div>
      {rec.games.length === 0 ? <p className="empty">No earlier meetings stored for this competition and season.</p> : (
        <ul className="h2hlist">
          {rec.games.map((g) => (
            <li key={g.id}>
              <span className="d">{new Date(g.kickoff).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}</span>
              <span className="h">{g.home}</span><span className="s">{g.score}</span><span>{g.away}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function LeagueTable({ rows, highlight }: { rows: TableRow[]; highlight: number[] }) {
  if (!rows.length) return <p className="empty">No finished matches yet, so there's no table.</p>;
  return (
    <div className="scroll">
      <table className="lt">
        <thead><tr><th>#</th><th>Team</th><th>P</th><th>W</th><th>D</th><th>L</th><th>GD</th><th>Pts</th></tr></thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={r.id} className={highlight.includes(r.id) ? "hl" : ""}>
              <td>{i + 1}</td><td>{r.name}</td><td>{r.played}</td><td>{r.won}</td><td>{r.drawn}</td><td>{r.lost}</td><td>{r.gd > 0 ? `+${r.gd}` : r.gd}</td><td>{r.pts}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
