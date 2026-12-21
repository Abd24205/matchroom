"use client";
import { useEffect, useState } from "react";
import { supabaseBrowser as sb } from "./supabase-browser";

// null = still checking, true/false = known
export function useSignedIn() {
  const [s, setS] = useState<boolean | null>(null);
  useEffect(() => {
    sb.auth.getSession().then(({ data }) => setS(!!data.session));
    const { data: sub } = sb.auth.onAuthStateChange((_e, x) => setS(!!x));
    return () => sub.subscription.unsubscribe();
  }, []);
  return s;
}
