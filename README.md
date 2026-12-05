# American Political Corruption Tracker

An open-source, zero-server public accountability database tracking alleged corruption, conflicts of interest, and abuses of power involving Donald Trump, his administration, and Republican Party officials from **January 20, 2025 to the present**.

Built for poidh bounty #1577: [https://poidh.xyz/base/bounty/1577](https://poidh.xyz/base/bounty/1577)

> **Presumption of Innocence Notice:** Inclusion in this tracker is not a finding of wrongdoing; individuals named are presumed innocent until a court rules otherwise. Contested claims and unresolved complaints are explicitly labeled as `allegation` alongside their supporting citation.

---

## Core Design: Two-Layer Verification

Rather than summarizing headlines, each record in `data/entries.json` (also exported as `data/entries.csv`) is anchored in credible investigative reporting and cites the primary public records behind it wherever they are publicly available:

- **Layer One — Investigative Reporting and Watchdog Documentation:** ProPublica, Citizens for Responsibility and Ethics in Washington (CREW), Campaign Legal Center (CLC), Government Executive, Project On Government Oversight (POGO), Oversight.gov inspector general reports, Letters from an American by Heather Cox Richardson, and national news organizations.
- **Layer Two — Primary Public Records Cross-References (`data/layer2.json`):** A companion cross-reference dataset compiled from primary public records. It currently contains exactly three record sets: (1) Federal Election Commission (`fec.gov`) committee summary filings for **3 committees**, with receipts and disbursements (including Make America Great Again Incorporated, C00892471); (2) **15 USAspending (`usaspending.gov`) federal prime award records**; and (3) ProPublica Nonprofit Explorer IRS Form 990 profiles for **2 nonprofits** (America First Policy Institute and Heritage Foundation). A `court_dockets` collection is defined in the schema but is currently **empty (0 records)**. Other primary sources — lobbying disclosures, financial disclosures, court records, and Foreign Agents Registration Act filings — are cited at the individual entry level in each record's `sources`, not compiled into the Layer Two dataset.

---

## Dataset Schema (`data/entries.json` & `data/entries.csv`)

Each record in `data/entries.json` contains:

| Field | Type | Description |
| :--- | :--- | :--- |
| `id` | `string` | Unique identifier (`CASE-YYYY-NNN`) |
| `date` | `string` | ISO date (`YYYY-MM-DD`), strictly `>= 2025-01-20` |
| `title` | `string` | Descriptive headline |
| `summary` | `string` | Original prose summary with explicit early attribution |
| `persons` | `{ name, role }[]` | Named individuals and their roles |
| `organizations` | `string[]` | Referenced agencies, companies, committees, and groups |
| `category` | `string` | One of the 10 standardized classifications |
| `status` | `string` | Exactly one of the 5 verification statuses |
| `status_basis` | `string` | Short quote or paraphrase justifying the status label |
| `amount_usd` | `number \| null` | Sourced dollar amount (`null` if no verified dollar figure) |
| `amount_basis` | `string \| null` | Basis explaining `amount_usd` |
| `sources` | `{ name, url }[]` | At least one verified live HTTP 200 link |

### Standardized Categories
- `retaliation / weaponization`
- `misuse of office`
- `ethics violation`
- `conflict of interest`
- `pardons / clemency`
- `law enforcement interference`
- `campaign finance`
- `emoluments / foreign payments`
- `contracting / procurement`
- `other`

### Standardized Status Labels
- `allegation`
- `documented fact`
- `ongoing investigation`
- `official finding`
- `court ruling`

---

## Integrity Rules

1. **Zero Fabrication:** No case, dollar figure, date, or quotation may be added without reading and verifying the underlying source.
2. **Every Link Verified Live:** Every entry includes at least one live working URL checked by `tools/validate.py` prior to release.
3. **Original Summaries With Prominent Attribution:** Summaries are written in original prose, avoid copying article text beyond short attributed quotes, and link directly to the source reporting and filings.
4. **Explicit Labeling & Presumption of Innocence:** Allegations are labeled strictly as `allegation`, and the presumption-of-innocence disclaimer remains permanently displayed.
5. **Plain Full-Word English Interface:** Interface labels, filters, and dates use complete English words without abbreviations.
6. **Range Convention:** Where a cited source reports a dollar figure as a range (for example a financial-disclosure band), `amount_usd` records the documented lower bound of the range, and `amount_basis` states the full range.
7. **Date Convention:** `date` records the date of the reported event where the source documents a discrete event date. Where a report documents ongoing, cumulative, or previously unreported conduct without a single documented event date, `date` records the date of the report.

---

## Reproducing, Validating, and Extending the Dataset

### 1. Validate Schema, CSV Parity, and Live Source URLs
Run the verification script to check all schema constraints, verify `data/entries.csv` parity with `data/entries.json`, and fetch every source URL live across all domains:

```bash
python3 tools/validate.py
```

For fast offline schema and file parity checks without network requests:

```bash
python3 tools/validate.py --skip-network
```

### 2. Run Locally or Build Standalone Static Output for GitHub Pages
No backend server is required. To develop locally or regenerate the standalone zero-build-step `docs/index.html` page for GitHub Pages:

```bash
npm install
npm run dev
```

To build `dist/` and package the self-contained single-file `docs/index.html` (which can be opened directly in any browser or served via GitHub Pages `/docs`):

```bash
npm run build
node scripts/make_standalone.mjs
```

---

## Complete Directory of Forty-Five Reference Sources

### Reporting and Watchdog Layer
1. ProPublica — https://www.propublica.org
2. ProPublica Nonprofit Explorer — https://projects.propublica.org/nonprofits/
3. ProPublica Nonprofit Explorer API — https://projects.propublica.org/nonprofits/api/v2
4. ProPublica Data Store — https://projects.propublica.org/datastore/ *(frozen archive)*
5. CREW — https://www.citizensforethics.org
6. POGO — https://www.pogo.org
7. Campaign Legal Center — https://campaignlegal.org
8. Oversight.gov — https://www.oversight.gov/reports/federal
9. GovExec — https://www.govexec.com
10. Letters from an American — https://heathercoxrichardson.substack.com

### Campaign Finance
11. openFEC API — https://api.open.fec.gov/v1/
12. FEC Developer Docs — https://api.open.fec.gov/developers/
13. FEC Bulk Data — https://www.fec.gov/data/browse-data/?tab=bulk-data
14. OpenSecrets Bulk Data — https://www.opensecrets.org/open-data/bulk-data *(OpenSecrets API discontinued April 2025; use bulk files)*
15. FollowTheMoney — https://www.followthemoney.org *(state-level data current through 2024 cycle)*

### Lobbying
16. Senate LDA Lobbying Database — https://lda.senate.gov
17. OpenSecrets Lobbying — https://www.opensecrets.org

### Official Financial Disclosures & Stock Trading
18. House Financial Disclosures — https://disclosures-clerk.house.gov
19. Senate Financial Disclosures — https://efdsearch.senate.gov/search/home/
20. Office of Government Ethics — https://www.oge.gov
21. Capitol Trades — https://www.capitoltrades.com *(unofficial aggregator; cross-check primary filings)*
22. House Stock Watcher Data — https://house-stock-watcher-data.s3-us-west-2.amazonaws.com/data/all_transactions.json *(unofficial aggregator)*
23. Senate Stock Watcher Data — https://senate-stock-watcher-data.s3-us-west-2.amazonaws.com/aggregate/all_transactions.json *(unofficial aggregator)*
24. Quiver API Docs — https://api.quiverquant.com/docs/quickstart *(paid API)*

### Law Enforcement & Courts
25. DOJ Press Releases — https://www.justice.gov/opa/pr
26. FBI Press Releases — https://www.fbi.gov/news/press-releases
27. CourtListener — https://www.courtlistener.com
28. CourtListener API — https://www.courtlistener.com/api/rest/v4/
29. PACER — https://pacer.uscourts.gov *(paid per page; use CourtListener/RECAP as free path)*
30. House Committee on Ethics Reports — https://ethics.house.gov/category/committee-reports/
31. Senate Select Committee on Ethics — http://www.ethics.senate.gov
32. FEC Enforcement Search (MUR) — https://www.fec.gov/data/legal/search/murs/
33. NAAG Multistate Settlements Database — https://www.naag.org/news-resources/research-data/multistate-settlements-database/

### Federal Spending & Contracts
34. USAspending API — https://api.usaspending.gov/api/v2/
35. USAspending API Docs — https://api.usaspending.gov/docs/endpoints
36. USAspending Bulk Award Archive — https://www.usaspending.gov/download_center/award_data_archive
37. SAM.gov Entity API — https://open.gsa.gov/api/entity-api/ *(free account and API key required)*

### Foreign Influence
38. FARA Database — https://www.fara.gov
39. DOJ FARA Unit — https://www.justice.gov/nsd-fara
40. OpenSecrets Foreign Lobby Watch — https://www.opensecrets.org/fara/

### Clemency
41. DOJ Pardon Attorney Statistics — https://www.justice.gov/pardon/clemency-statistics

### People & Corporate Reference Data
42. Congress Legislators Data — https://github.com/unitedstates/congress-legislators
43. GovTrack API — https://www.govtrack.us/api/v2
44. Congress.gov API — https://api.congress.gov/v3 *(successor to retired ProPublica Congress API)*
45. OpenCorporates — https://opencorporates.com *(free web search; paid API)*

---

## License

Released under the [MIT License](./LICENSE).
