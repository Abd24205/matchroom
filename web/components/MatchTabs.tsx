"use client";
import { ReactNode, useEffect, useState } from "react";
import "./matchpage.css";

export type Tab = { id: string; label: string; content: ReactNode };

// Keeps every panel mounted (chat stays connected). Pinning a stat/minute jumps to the Chat tab.
export default function MatchTabs({ tabs }: { tabs: Tab[] }) {
  const [active, setActive] = useState(tabs[0].id);
  useEffect(() => {
    const go = () => setActive("chat");
    window.addEventListener("matchroom:pin", go);
    return () => window.removeEventListener("matchroom:pin", go);
  }, []);
  return (
    <>
      <div className="tabs-bar" role="tablist">
        {tabs.map((t) => (
          <button key={t.id} role="tab" className={active === t.id ? "on" : ""} onClick={() => setActive(t.id)}>{t.label}</button>
        ))}
      </div>
      {tabs.map((t) => <div key={t.id} hidden={active !== t.id}>{t.content}</div>)}
    </>
  );
}
