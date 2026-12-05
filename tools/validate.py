#!/usr/bin/env python3
"""
Validation and live link-verification script for the American Political Corruption Tracker.

Checks:
1. Schema and integrity rules on data/entries.json:
   - Required fields present on every entry
   - Date >= 2025-01-20 and valid ISO format (YYYY-MM-DD)
   - Category is one of the 10 permitted labels
   - Status is one of the 5 permitted labels
   - status_basis is non-empty
   - amount_usd is either null or paired with a non-empty amount_basis
   - Every entry has at least one source {name, url}
2. CSV export parity (data/entries.csv matches data/entries.json)
3. Static/public/bundle parity (public/data/entries.json and src/data/entries.json)
4. Live HTTP 200 verification for every unique source URL in data/entries.json and src/data/layer2.json.
   Use --skip-network to validate schema and file parity offline.
"""

from __future__ import annotations

import argparse
import csv
import json
import re
import subprocess
import sys
import time
import urllib.error
import urllib.request
from collections import defaultdict
from pathlib import Path
from urllib.parse import urlparse

ROOT = Path(__file__).resolve().parent.parent

VALID_CATEGORIES = {
    "retaliation / weaponization",
    "misuse of office",
    "ethics violation",
    "conflict of interest",
    "pardons / clemency",
    "law enforcement interference",
    "campaign finance",
    "emoluments / foreign payments",
    "contracting / procurement",
    "other",
}

VALID_STATUSES = {
    "allegation",
    "documented fact",
    "ongoing investigation",
    "official finding",
    "court ruling",
}

CHROME_UA = (
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) "
    "AppleWebKit/537.36 (KHTML, like Gecko) "
    "Chrome/126.0.0.0 Safari/537.36"
)


def validate_schema(entries: list[dict]) -> list[str]:
    errors: list[str] = []
    seen_ids: set[str] = set()

    for idx, entry in enumerate(entries):
        eid = entry.get("id", f"<missing-id-{idx}>")
        if not isinstance(eid, str) or not eid.strip():
            errors.append(f"Entry {idx}: missing or invalid id")
        elif eid in seen_ids:
            errors.append(f"Entry {eid}: duplicate id")
        seen_ids.add(eid)

        date = entry.get("date", "")
        if not isinstance(date, str) or not re.fullmatch(r"\d{4}-\d{2}-\d{2}", date):
            errors.append(f"Entry {eid}: invalid date format '{date}'")
        elif date < "2025-01-20":
            errors.append(f"Entry {eid}: date '{date}' predates January 20, 2025")

        for req_str in ("title", "summary", "status_basis"):
            val = entry.get(req_str)
            if not isinstance(val, str) or len(val.strip()) < 10:
                errors.append(f"Entry {eid}: '{req_str}' is missing or too short")

        cat = entry.get("category")
        if cat not in VALID_CATEGORIES:
            errors.append(f"Entry {eid}: invalid category '{cat}'")

        status = entry.get("status")
        if status not in VALID_STATUSES:
            errors.append(f"Entry {eid}: invalid status '{status}'")

        persons = entry.get("persons")
        if not isinstance(persons, list) or len(persons) == 0:
            errors.append(f"Entry {eid}: persons must be a non-empty list")
        else:
            for p in persons:
                if not isinstance(p, dict) or not p.get("name") or not p.get("role"):
                    errors.append(f"Entry {eid}: each person must include name and role")

        orgs = entry.get("organizations")
        if not isinstance(orgs, list) or any(not isinstance(o, str) or not o.strip() for o in orgs):
            errors.append(f"Entry {eid}: organizations must be a list of non-empty strings")

        amt = entry.get("amount_usd")
        amt_basis = entry.get("amount_basis")
        if amt is not None:
            if not isinstance(amt, (int, float)) or amt <= 0:
                errors.append(f"Entry {eid}: amount_usd must be positive number or null")
            if not isinstance(amt_basis, str) or len(amt_basis.strip()) < 8:
                errors.append(f"Entry {eid}: amount_usd present without explanatory amount_basis")

        sources = entry.get("sources")
        if not isinstance(sources, list) or len(sources) == 0:
            errors.append(f"Entry {eid}: must contain at least one source")
        else:
            for s in sources:
                if not isinstance(s, dict) or not s.get("name") or not isinstance(s.get("url"), str):
                    errors.append(f"Entry {eid}: malformed source entry {s}")
                elif not s["url"].startswith(("https://", "http://")):
                    errors.append(f"Entry {eid}: invalid source URL '{s['url']}'")

    return errors


def validate_parity(entries: list[dict]) -> list[str]:
    errors: list[str] = []
    csv_path = ROOT / "data" / "entries.csv"
    if not csv_path.exists():
        errors.append("Missing data/entries.csv")
    else:
        with csv_path.open("r", encoding="utf-8", newline="") as f:
            rows = list(csv.DictReader(f))
        if len(rows) != len(entries):
            errors.append(f"CSV row count ({len(rows)}) does not match JSON count ({len(entries)})")
        else:
            csv_ids = [r["id"] for r in rows]
            json_ids = [e["id"] for e in entries]
            if csv_ids != json_ids:
                errors.append("CSV entry IDs do not match JSON entry IDs")

    for mirror in (ROOT / "public" / "data" / "entries.json", ROOT / "src" / "data" / "entries.json"):
        if not mirror.exists():
            errors.append(f"Missing mirrored dataset {mirror.relative_to(ROOT)}")
        else:
            mirror_data = json.loads(mirror.read_text(encoding="utf-8"))
            if mirror_data != entries:
                errors.append(f"{mirror.relative_to(ROOT)} is out of sync with data/entries.json")

    return errors


def check_url_urllib(url: str) -> int:
    req = urllib.request.Request(
        url,
        headers={
            "User-Agent": CHROME_UA,
            "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
            "Accept-Language": "en-US,en;q=0.9",
        },
    )
    try:
        with urllib.request.urlopen(req, timeout=18) as resp:
            return resp.status
    except urllib.error.HTTPError as e:
        return e.code
    except Exception:
        return 0


def check_url_curl(url: str) -> int:
    try:
        res = subprocess.run(
            [
                "curl",
                "-sL",
                "-o",
                "/dev/null",
                "-w",
                "%{http_code}",
                "-A",
                CHROME_UA,
                "-H",
                "Accept: text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
                "-H",
                "Accept-Language: en-US,en;q=0.9",
                "--max-time",
                "20",
                url,
            ],
            capture_output=True,
            text=True,
            check=False,
        )
        return int(res.stdout.strip() or "0")
    except Exception:
        return 0


def verify_url(url: str) -> tuple[int, str]:
    domain = urlparse(url).netloc.lower()
    # The Guardian responds cleanly to urllib while blocking curl TLS fingerprint;
    # Cloudflare-protected domains (citizensforethics.org, etc.) respond cleanly to curl.
    if "theguardian.com" in domain:
        code = check_url_urllib(url)
        if code == 200:
            return code, "urllib"
        code2 = check_url_curl(url)
        return code2, "curl"

    code = check_url_curl(url)
    if code == 200:
        return code, "curl"
    if code == 429:
        time.sleep(2.5)
        code = check_url_curl(url)
        if code == 200:
            return code, "curl-retry"
    code2 = check_url_urllib(url)
    return (code2 if code2 == 200 else code), ("urllib" if code2 == 200 else "curl")


def main() -> int:
    parser = argparse.ArgumentParser(description="Validate tracker dataset and verify all source URLs.")
    parser.add_argument("--skip-network", action="store_true", help="Skip live HTTP verification")
    args = parser.parse_args()

    entries_path = ROOT / "data" / "entries.json"
    if not entries_path.exists():
        print("ERROR: data/entries.json not found", file=sys.stderr)
        return 1

    entries = json.loads(entries_path.read_text(encoding="utf-8"))
    print(f"Loaded {len(entries)} entries from data/entries.json")

    schema_errors = validate_schema(entries)
    parity_errors = validate_parity(entries)
    all_errors = schema_errors + parity_errors

    if all_errors:
        print("\nSCHEMA / PARITY ERRORS:")
        for err in all_errors:
            print(f"  - {err}")
        return 1

    print("Schema and file parity checks passed.")

    if args.skip_network:
        return 0

    unique_urls: list[str] = []
    seen: set[str] = set()
    for e in entries:
        for s in e["sources"]:
            if s["url"] not in seen:
                seen.add(s["url"])
                unique_urls.append(s["url"])

    l2_path = ROOT / "src" / "data" / "layer2.json"
    if l2_path.exists():
        l2 = json.loads(l2_path.read_text(encoding="utf-8"))
        for bucket in ("fec_committees", "usaspending_awards", "nonprofits"):
            for item in l2.get(bucket, []):
                u = item.get("url")
                if u and u not in seen:
                    seen.add(u)
                    unique_urls.append(u)

    from concurrent.futures import ThreadPoolExecutor

    by_domain: dict[str, list[str]] = defaultdict(list)
    for u in unique_urls:
        by_domain[urlparse(u).netloc.lower()].append(u)

    print(f"Verifying {len(unique_urls)} unique source URLs across {len(by_domain)} domains...")
    failures: list[tuple[str, int]] = []
    verified_count = 0

    def check_domain(urls_for_domain: list[str]) -> list[tuple[str, int, str]]:
        out: list[tuple[str, int, str]] = []
        for idx_d, url in enumerate(urls_for_domain):
            if idx_d > 0:
                time.sleep(0.55)
            code, transport = verify_url(url)
            out.append((url, code, transport))
        return out

    with ThreadPoolExecutor(max_workers=6) as pool:
        for res_list in pool.map(check_domain, by_domain.values()):
            for url, code, transport in res_list:
                verified_count += 1
                if code != 200:
                    failures.append((url, code))
                    print(f"  [{verified_count}/{len(unique_urls)}] FAIL ({code}) {url}")
                elif verified_count % 25 == 0 or verified_count == len(unique_urls):
                    print(f"  [{verified_count}/{len(unique_urls)}] OK ({transport}) {urlparse(url).netloc}")

    if failures:
        print(f"\nFAILED URLs ({len(failures)}):")
        for url, code in failures:
            print(f"  [{code}] {url}")
        return 1

    print(f"\nAll {len(unique_urls)} source URLs verified HTTP 200 OK.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
