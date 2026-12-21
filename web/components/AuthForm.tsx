"use client";
import { useState } from "react";
import { supabaseBrowser as sb } from "@/lib/supabase-browser";
import "./chat.css";

export default function AuthForm() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState<string | null>(null);

  async function go(mode: "in" | "up") {
    setErr(null);
    const creds = { email, password };
    const { error } = mode === "in" ? await sb.auth.signInWithPassword(creds) : await sb.auth.signUp(creds);
    if (error) setErr(error.message);
  }
  const ok = !!email && password.length >= 6;
  return (
    <div className="chat">
      <div className="login">
        <input type="email" value={email} placeholder="Email" onChange={(e) => setEmail(e.target.value)} />
        <input type="password" value={password} placeholder="Password (6+ characters)" onChange={(e) => setPassword(e.target.value)} onKeyDown={(e) => e.key === "Enter" && ok && go("in")} />
        <button onClick={() => go("in")} disabled={!ok}>Log in</button>
        <button onClick={() => go("up")} disabled={!ok}>Sign up</button>
      </div>
      {err && <p className="err">{err}</p>}
    </div>
  );
}
