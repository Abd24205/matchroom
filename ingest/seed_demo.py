"""Seed SAMPLE events/stats on the latest finished match so the Phase 2 UI has something to show.
Goals match the real scoreline; everything else is made up."""
import os, random, requests
from dotenv import load_dotenv

load_dotenv()
clean = lambda v: v.strip().strip('"').strip("'")
SB_URL = clean(os.environ["SUPABASE_URL"]).rstrip("/")
SB_KEY = clean(os.environ["SUPABASE_SERVICE_KEY"])
H = {"apikey": SB_KEY, "Content-Type": "application/json"}
if not SB_KEY.startswith("sb_"):
    H["Authorization"] = f"Bearer {SB_KEY}"

def call(method, path, **kw):
    r = requests.request(method, f"{SB_URL}/rest/v1/{path}", headers={**H, **kw.pop("headers", {})}, timeout=30, **kw)
    if not r.ok:
        print("Supabase error:", r.status_code, r.text)
        r.raise_for_status()
    return r

m = call("GET", "matches?status=eq.FINISHED&select=id,home_score,away_score&order=kickoff.desc&limit=1").json()
if not m:
    raise SystemExit("No FINISHED matches found. Run ingest.py first.")
m = m[0]; mid = m["id"]
random.seed(mid)

events = []
for side, goals in (("home", m["home_score"] or 0), ("away", m["away_score"] or 0)):
    for _ in range(goals):
        events.append({"minute": random.randint(2, 90), "type": "goal", "side": side, "player": f"{side.title()} Striker (sample)"})
    for _ in range(random.randint(0, 3)):
        events.append({"minute": random.randint(10, 88), "type": "yellow", "side": side, "player": f"{side.title()} Defender (sample)"})
    events.append({"minute": random.randint(55, 80), "type": "sub", "side": side, "player": f"{side.title()} Sub (sample)", "detail": "On for midfielder"})
for e in events:
    e["match_id"] = mid
    e.setdefault("detail", None)

call("DELETE", f"match_events?match_id=eq.{mid}")
call("POST", "match_events", json=events)

pos = random.randint(38, 62)
stats = [
    ("possession", pos, 100 - pos), ("shots", random.randint(6, 18), random.randint(6, 18)),
    ("shots_on_target", random.randint(2, 8), random.randint(2, 8)),
    ("corners", random.randint(2, 9), random.randint(2, 9)), ("fouls", random.randint(7, 16), random.randint(7, 16)),
]
call("POST", "match_stats?on_conflict=match_id,stat", headers={"Prefer": "resolution=merge-duplicates"},
     json=[{"match_id": mid, "stat": s, "home": h, "away": a} for s, h, a in stats])
print(f"Seeded sample data for match {mid} -> http://localhost:3001/match/{mid}")
