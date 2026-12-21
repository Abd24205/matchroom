"use client";
import { useCallback, useEffect, useState } from "react";
import { supabaseBrowser as sb } from "@/lib/supabase-browser";
import { useSignedIn } from "@/lib/useSignedIn";
import "./matchpage.css";

type Counts = { vh: number; vd: number; va: number };

export default function FanVote({ matchId, open, home, away }: { matchId: number; open: boolean; home: string; away: string }) {
  const signedIn = useSignedIn();
  const [c, setC] = useState<Counts>({ vh: 0, vd: 0, va: 0 });
  const [mine, setMine] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const load = useCallback(async () => {
    const { data } = await sb.rpc("vote_counts", { p_match: matchId });
    const r = (data as Counts[] | null)?.[0];
    if (r) setC({ vh: Number(r.vh), vd: Number(r.vd), va: Number(r.va) });
  }, [matchId]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    if (!signedIn) { setMine(null); return; }
    sb.from("match_votes").select("choice").eq("match_id", matchId).maybeSingle().then(({ data }) => setMine(data?.choice ?? null));
  }, [signedIn, matchId]);

  async function cast(choice: string) {
    setErr(null);
    const { error } = await sb.rpc("cast_vote", { p_match: matchId, p_choice: choice });
    if (error) return setErr(error.message);
    setMine(choice); load();
  }

  const total = c.vh + c.vd + c.va;
  const pct = (n: number) => (total ? Math.round((n / total) * 100) : 0);
  const opts: [string, string, number][] = [["home", home, c.vh], ["draw", "Draw", c.vd], ["away", away, c.va]];
  const canVote = open && !!signedIn;

  return (
    <div className="vote">
      <div className="opts">
        {opts.map(([k, name, n]) => (
          <button key={k} className={`opt ${mine === k ? "on" : ""}`} disabled={!canVote} onClick={() => cast(k)}>
            {name}{total > 0 && <><br />{pct(n)}%</>}
          </button>
        ))}
      </div>
      {total > 0 && <div className="bar"><i className="a" style={{ width: `${pct(c.vh)}%` }} /><i className="c" style={{ width: `${pct(c.vd)}%` }} /><i className="b" style={{ width: `${pct(c.va)}%` }} /></div>}
      <p className="hint" style={{ marginTop: ".5rem" }}>
        {total} vote{total === 1 ? "" : "s"} · {!open ? "voting is closed once the match starts" : signedIn ? (mine ? "you can change your vote until kickoff" : "pick one") : "log in (Chat tab) to vote"}
      </p>
      {err && <p className="err">{err}</p>}
    </div>
  );
}
