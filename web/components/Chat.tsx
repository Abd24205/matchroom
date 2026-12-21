"use client";
import { useEffect, useRef, useState } from "react";
import { supabaseBrowser as sb } from "@/lib/supabase-browser";
import "./chat.css";

type Msg = { id: string; author: string | null; body: string; pin_minute: number | null; pin_stat: string | null; created_at: string };
const COLS = "id, author, body, pin_minute, pin_stat, created_at";
const STATS: [string, string][] = [["", "Pin to stat"], ["possession", "Possession"], ["shots", "Shots"], ["shots_on_target", "On target"], ["corners", "Corners"], ["fouls", "Fouls"]];

export default function Chat({ matchId, roomId: fixedRoomId }: { matchId: number; roomId?: string }) {
  const [roomId, setRoomId] = useState<string | null>(null);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [signedIn, setSignedIn] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [note, setNote] = useState<string | null>(null);
  const [body, setBody] = useState("");
  const [minute, setMinute] = useState("");
  const [stat, setStat] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);

  const add = (m: Msg) => setMsgs((cur) => (cur.some((x) => x.id === m.id) ? cur : [...cur, m]));

  useEffect(() => {
    sb.auth.getSession().then(({ data }) => setSignedIn(!!data.session));
    const { data: sub } = sb.auth.onAuthStateChange((_e, s) => setSignedIn(!!s));
    return () => sub.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    let cancelled = false;
    let channel: ReturnType<typeof sb.channel> | null = null;
    (async () => {
      const rpc = fixedRoomId ? null : await sb.rpc("get_public_room", { p_match: matchId });
      const rid = fixedRoomId ?? rpc?.data;
      const error = rpc?.error;
      if (cancelled) return;
      if (error || !rid) { setErr(error?.message ?? "Couldn't open the room"); return; }
      setRoomId(rid as string);
      const { data } = await sb.from("messages").select(COLS).eq("room_id", rid).order("created_at", { ascending: true }).limit(100);
      if (cancelled) return;
      setMsgs((data ?? []) as Msg[]);
      channel = sb
        .channel(`room-${rid}`)
        .on("postgres_changes", { event: "INSERT", schema: "public", table: "messages", filter: `room_id=eq.${rid}` }, (p) => add(p.new as Msg))
        .subscribe();
    })();
    return () => { cancelled = true; if (channel) sb.removeChannel(channel); };
  }, [matchId, fixedRoomId]);

  useEffect(() => {
    const h = (e: Event) => {
      const d = (e as CustomEvent<{ stat?: string; minute?: number }>).detail ?? {};
      if (d.stat) setStat(d.stat);
      if (d.minute != null) setMinute(String(d.minute));
    };
    window.addEventListener("matchroom:pin", h);
    return () => window.removeEventListener("matchroom:pin", h);
  }, []);

  useEffect(() => { if (listRef.current) listRef.current.scrollTop = listRef.current.scrollHeight; }, [msgs]);

  async function auth(mode: "in" | "up") {
    setErr(null); setNote(null);
    const creds = { email, password };
    const { data, error } = mode === "in" ? await sb.auth.signInWithPassword(creds) : await sb.auth.signUp(creds);
    if (error) setErr(error.message);
    else if (mode === "up" && !data.session) setNote("Account created, but email confirmation is still on in Supabase. Turn it off (Authentication > Sign In / Providers > Email), then use Log in.");
  }

  async function send() {
    if (!roomId || !body.trim()) return;
    setBusy(true); setErr(null);
    const { data, error } = await sb.from("messages")
      .insert({ room_id: roomId, body, pin_minute: minute ? Number(minute) : null, pin_stat: stat || null })
      .select(COLS).single();
    setBusy(false);
    if (error) { setErr(error.message); return; }
    add(data as Msg);
    setBody(""); setMinute(""); setStat("");
  }

  return (
    <div className="chat">
      <div className="list" ref={listRef}>
        {msgs.length === 0 && <p className="empty">No messages yet. Start the conversation.</p>}
        {msgs.map((m) => (
          <div className="msg" key={m.id}>
            <span className="who">{m.author ?? "Fan"}</span>
            {m.pin_minute != null && <span className="chip">⏱ {m.pin_minute}'</span>}
            {m.pin_stat && <span className="chip">📊 {m.pin_stat.replace(/_/g, " ")}</span>}
            {m.body}
          </div>
        ))}
      </div>

      {signedIn ? (
        <div className="composer">
          <input value={body} maxLength={500} placeholder="Say something about the match…" onChange={(e) => setBody(e.target.value)} onKeyDown={(e) => e.key === "Enter" && send()} />
          <input value={minute} type="number" min={0} max={130} placeholder="Min" onChange={(e) => setMinute(e.target.value)} />
          <select value={stat} onChange={(e) => setStat(e.target.value)}>{STATS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
          <button onClick={send} disabled={busy || !body.trim()}>Send</button>
        </div>
      ) : (
        <div className="login">
          <input type="email" value={email} placeholder="Email" onChange={(e) => setEmail(e.target.value)} />
          <input type="password" value={password} placeholder="Password (6+ characters)" onChange={(e) => setPassword(e.target.value)} onKeyDown={(e) => e.key === "Enter" && email && password.length >= 6 && auth("in")} />
          <button onClick={() => auth("in")} disabled={!email || password.length < 6}>Log in</button>
          <button onClick={() => auth("up")} disabled={!email || password.length < 6}>Sign up</button>
        </div>
      )}
      {note && <p className="note">{note}</p>}
      {err && <p className="err">{err}</p>}
    </div>
  );
}
