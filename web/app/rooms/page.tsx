"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { supabaseBrowser as sb } from "@/lib/supabase-browser";
import { useSignedIn } from "@/lib/useSignedIn";
import AuthForm from "@/components/AuthForm";
import "@/components/rooms.css";

type T = { name: string; short_name: string | null };
type Row = { room: { id: string; name: string | null; match_id: number; match: { kickoff: string; home: T | null; away: T | null } | null } };

export default function MyRooms() {
  const signedIn = useSignedIn();
  const [rows, setRows] = useState<Row["room"][] | null>(null);

  useEffect(() => {
    if (!signedIn) return;
    sb.from("room_members")
      .select("room:rooms!inner(id, name, match_id, match:matches(kickoff, home:teams!matches_home_team_id_fkey(name, short_name), away:teams!matches_away_team_id_fkey(name, short_name)))")
      .then(({ data }) => setRows(((data ?? []) as unknown as Row[]).map((r) => r.room)));
  }, [signedIn]);

  if (signedIn === null) return <p className="empty">Loading…</p>;
  if (!signedIn) return (<><p>Log in to see your private rooms.</p><AuthForm /></>);
  if (!rows) return <p className="empty">Loading…</p>;
  if (!rows.length) return <p className="empty">No private rooms yet. Open a match and create one.</p>;

  return (
    <>
      <h1>My rooms</h1>
      <ul className="myrooms">
        {rows.map((r) => (
          <li key={r.id}>
            <Link href={`/match/${r.match_id}?room=${r.id}`}>🔒 {r.name ?? "Private"}</Link>
            <small>{r.match?.home?.short_name ?? r.match?.home?.name} vs {r.match?.away?.short_name ?? r.match?.away?.name}</small>
          </li>
        ))}
      </ul>
    </>
  );
}
