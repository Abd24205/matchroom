"""Load every league in one go (free plan allows ~10 requests/minute, so we pause between them)."""
import time
from ingest import main

LEAGUES = ["PL", "PD", "SA", "BL1", "FL1", "CL"]

for i, code in enumerate(LEAGUES):
    try:
        main(code)
    except Exception as e:  # keep going if one competition isn't on your plan
        print(f"{code}: skipped ({e})")
    if i < len(LEAGUES) - 1:
        time.sleep(8)
