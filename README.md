# MatchRoom
Football second-screen app: live match data + a chat room per match + post-match "best ideas" report.

## Setup (Phase 1)
1. Create a free Supabase project. Run `supabase/schema.sql` in the SQL editor.
2. Get a free key at football-data.org.
3. Ingest:
   ```
   cd ingest && pip install -r requirements.txt
   cp .env.example .env   # fill in keys
   python ingest.py PL    # competition code: PL, PD, SA, BL1, CL
   ```
4. Web:
   ```
   cd web && npm install
   cp .env.example .env.local   # fill in Supabase URL + anon key
   npm run dev
   ```

## Roadmap
- [x] Phase 1: schema, ingestion, match list + match page
- [ ] Phase 2: live stats panel + timeline
- [ ] Phase 3: public chat per match (Supabase Realtime), comments pinned to a minute/stat
- [ ] Phase 4: private rooms via invite code
- [ ] Phase 5: predictions + post-match report (Claude API)
