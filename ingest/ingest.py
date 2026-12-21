"""Pull fixtures/scores from football-data.org and upsert into Supabase."""
import os, sys, requests
from dotenv import load_dotenv

load_dotenv()
FD_KEY = os.environ["FOOTBALL_DATA_KEY"].strip().strip('"').strip("'")
SB_URL = os.environ["SUPABASE_URL"].strip().strip('"').strip("'").rstrip("/")
SB_KEY = os.environ["SUPABASE_SERVICE_KEY"].strip().strip('"').strip("'")

def sb_headers():
    h = {
        "apikey": SB_KEY,
        "Content-Type": "application/json",
        "Prefer": "resolution=merge-duplicates",
    }
    # New-style sb_secret_ keys must not go in the Authorization header
    if not SB_KEY.startswith("sb_"):
        h["Authorization"] = f"Bearer {SB_KEY}"
    return h

def sb_upsert(table, rows):
    if not rows:
        return
    r = requests.post(
        f"{SB_URL}/rest/v1/{table}?on_conflict=id",
        headers=sb_headers(),
        json=rows,
        timeout=30,
    )
    if not r.ok:
        print(f"Supabase error on '{table}': {r.status_code} {r.text}")
        r.raise_for_status()

def main(code="PL"):
    r = requests.get(
        f"https://api.football-data.org/v4/competitions/{code}/matches",
        headers={"X-Auth-Token": FD_KEY},
        timeout=30,
    )
    r.raise_for_status()
    matches = r.json()["matches"]

    teams, rows = {}, []
    for m in matches:
        for side in ("homeTeam", "awayTeam"):
            t = m[side]
            if t.get("id"):
                teams[t["id"]] = {
                    "id": t["id"],
                    "name": t["name"],
                    "short_name": t.get("shortName"),
                    "crest_url": t.get("crest"),
                }
        ft = m["score"]["fullTime"]
        rows.append({
            "id": m["id"],
            "competition": code,
            "matchday": m.get("matchday"),
            "kickoff": m["utcDate"],
            "status": m["status"],
            "home_team_id": m["homeTeam"].get("id"),
            "away_team_id": m["awayTeam"].get("id"),
            "home_score": ft["home"],
            "away_score": ft["away"],
        })

    sb_upsert("teams", list(teams.values()))
    sb_upsert("matches", rows)
    print(f"{code}: upserted {len(teams)} teams, {len(rows)} matches")

if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "PL")