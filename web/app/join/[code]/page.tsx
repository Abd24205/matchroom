"use client";
import { useEffect, useState } from "react";
import { supabaseBrowser as sb } from "@/lib/supabase-browser";
import { useSignedIn } from "@/lib/useSignedIn";
import AuthForm from "@/components/AuthForm";

export default function JoinPage({ params }: { params: { code: string } }) {
  const signedIn = useSignedIn();
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    if (!signedIn) return;
    (async () => {
      const { data, error } = await sb.rpc("join_room_by_code", { p_code: params.code });
      if (error) return setErr(error.message);
      const r = data as { id: string; match_id: number };
      window.location.replace(`/match/${r.match_id}?room=${r.id}`);
    })();
  }, [signedIn, params.code]);

  if (signedIn === null) return <p className="empty">Loading…</p>;
  if (!signedIn) return (<><p>Log in or sign up to join this room.</p><AuthForm /></>);
  return err ? <p className="empty">{err}</p> : <p className="empty">Joining room…</p>;
}
