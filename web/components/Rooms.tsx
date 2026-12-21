"use client";
import { useCallback, useEffect, useState } from "react";
import { supabaseBrowser as sb } from "@/lib/supabase-browser";
import { useSignedIn } from "@/lib/useSignedIn";
import Chat from "./Chat";
import "./rooms.css";

type Room = { id: string; name: string | null; invite_code: string | null };

export default function Rooms({ matchId }: { matchId: number }) {
  const signedIn = useSignedIn();
  const [rooms, setRooms] = useState<Room[]>([]);
  const [active, setActive] = useState("public");
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const load = useCallback(async () => {
    const { data } = await sb.from("room_members").select("room:rooms!inner(id, name, invite_code, match_id)").eq("room.match_id", matchId);
    setRooms(((data ?? []) as unknown as { room: Room }[]).map((r) => r.room));
  }, [matchId]);

  useEffect(() => {
    if (signedIn) {
      load();
      const want = new URLSearchParams(window.location.search).get("room");
      if (want) setActive(want);
    } else { setRooms([]); setActive("public"); }
  }, [signedIn, load]);

  async function create() {
    setErr(null);
    const { data, error } = await sb.rpc("create_private_room", { p_match: matchId, p_name: name });
    if (error) return setErr(error.message);
    setName(""); await load(); setActive((data as { id: string }).id);
  }

  async function join() {
    setErr(null);
    const { data, error } = await sb.rpc("join_room_by_code", { p_code: code });
    if (error) return setErr(error.message);
    const r = data as { id: string; match_id: number };
    if (r.match_id === matchId) { setCode(""); await load(); setActive(r.id); }
    else window.location.href = `/match/${r.match_id}?room=${r.id}`;
  }

  const current = rooms.find((r) => r.id === active);
  const link = current?.invite_code ? `${window.location.origin}/join/${current.invite_code}` : "";

  return (
    <div className="rooms">
      <div className="tabs">
        <button className={`tab ${active === "public" ? "on" : ""}`} onClick={() => setActive("public")}>Public</button>
        {rooms.map((r) => (
          <button key={r.id} className={`tab ${active === r.id ? "on" : ""}`} onClick={() => setActive(r.id)}>🔒 {r.name ?? "Private"}</button>
        ))}
      </div>

      {current && (
        <p className="invite">
          Invite link: {link}
          <button onClick={() => { navigator.clipboard.writeText(link); setCopied(true); setTimeout(() => setCopied(false), 1500); }}>{copied ? "Copied" : "Copy"}</button>
        </p>
      )}

      <Chat key={active} matchId={matchId} roomId={active === "public" ? undefined : active} />

      {signedIn && (
        <div className="tools">
          <input value={name} maxLength={40} placeholder="New private room name" onChange={(e) => setName(e.target.value)} />
          <button onClick={create}>Create room</button>
          <input value={code} maxLength={8} placeholder="Invite code" onChange={(e) => setCode(e.target.value)} />
          <button onClick={join} disabled={!code}>Join</button>
        </div>
      )}
      {err && <p className="err">{err}</p>}
    </div>
  );
}
