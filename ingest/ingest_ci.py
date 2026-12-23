"""Scheduled refresh: all leagues, short pauses (free plan allows ~10 requests/minute)."""
import sys, time
from ingest import main

LEAGUES = ["PL", "PD", "SA", "BL1", "FL1", "CL"]
failed = 0
for i, code in enumerate(LEAGUES):
    try:
        main(code)
    except Exception as e:
        failed += 1
        print(f"{code}: skipped ({e})")
    if i < len(LEAGUES) - 1:
        time.sleep(2)
sys.exit(1 if failed == len(LEAGUES) else 0)  # only fail the run if everything failed
