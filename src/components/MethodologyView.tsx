import React, { useMemo, useState } from 'react';
import { ExternalLink, ShieldCheck, Terminal, BookOpen, Search } from 'lucide-react';
import { ALL_STATUSES, type EntryStatus } from '../types';
import { getStatusAccentClass, getStatusMarkerColor } from '../utils/formatters';

interface SourceDirectoryItem {
  number: number;
  layer: string;
  name: string;
  url: string;
  note?: string;
}

const REFERENCE_SOURCES: SourceDirectoryItem[] = [
  { number: 1, layer: 'Reporting and Watchdog Layer', name: 'ProPublica', url: 'https://www.propublica.org' },
  { number: 2, layer: 'Reporting and Watchdog Layer', name: 'ProPublica Nonprofit Explorer', url: 'https://projects.propublica.org/nonprofits/' },
  { number: 3, layer: 'Reporting and Watchdog Layer', name: 'ProPublica Nonprofit Explorer Application Programming Interface', url: 'https://projects.propublica.org/nonprofits/api/v2' },
  { number: 4, layer: 'Reporting and Watchdog Layer', name: 'ProPublica Data Store', url: 'https://projects.propublica.org/datastore/', note: 'Frozen historical archive; no longer updated.' },
  { number: 5, layer: 'Reporting and Watchdog Layer', name: 'Citizens for Responsibility and Ethics in Washington', url: 'https://www.citizensforethics.org' },
  { number: 6, layer: 'Reporting and Watchdog Layer', name: 'Project On Government Oversight', url: 'https://www.pogo.org' },
  { number: 7, layer: 'Reporting and Watchdog Layer', name: 'Campaign Legal Center', url: 'https://campaignlegal.org' },
  { number: 8, layer: 'Reporting and Watchdog Layer', name: 'Oversight Federal Inspector General Reports', url: 'https://www.oversight.gov/reports/federal' },
  { number: 9, layer: 'Reporting and Watchdog Layer', name: 'Government Executive', url: 'https://www.govexec.com' },
  { number: 10, layer: 'Reporting and Watchdog Layer', name: 'Letters from an American by Heather Cox Richardson', url: 'https://heathercoxrichardson.substack.com' },

  { number: 11, layer: 'Campaign Finance Records', name: 'Open Federal Election Commission Application Programming Interface', url: 'https://api.open.fec.gov/v1/' },
  { number: 12, layer: 'Campaign Finance Records', name: 'Federal Election Commission Developer Documentation', url: 'https://api.open.fec.gov/developers/' },
  { number: 13, layer: 'Campaign Finance Records', name: 'Federal Election Commission Bulk Data Portal', url: 'https://www.fec.gov/data/browse-data/?tab=bulk-data' },
  { number: 14, layer: 'Campaign Finance Records', name: 'OpenSecrets Open Data Bulk Files', url: 'https://www.opensecrets.org/open-data/bulk-data', note: 'The OpenSecrets Application Programming Interface was retired in April 2025; use bulk downloads.' },
  { number: 15, layer: 'Campaign Finance Records', name: 'FollowTheMoney State Campaign Data', url: 'https://www.followthemoney.org', note: 'State-level contributions current through the 2024 election cycle.' },

  { number: 16, layer: 'Federal Lobbying Disclosures', name: 'United States Senate Lobbying Disclosure Act Database', url: 'https://lda.senate.gov' },
  { number: 17, layer: 'Federal Lobbying Disclosures', name: 'OpenSecrets Lobbying Section', url: 'https://www.opensecrets.org' },

  { number: 18, layer: 'Financial Disclosures and Stock Trading', name: 'United States House of Representatives Financial Disclosures', url: 'https://disclosures-clerk.house.gov' },
  { number: 19, layer: 'Financial Disclosures and Stock Trading', name: 'United States Senate Financial Disclosures Search', url: 'https://efdsearch.senate.gov/search/home/' },
  { number: 20, layer: 'Financial Disclosures and Stock Trading', name: 'United States Office of Government Ethics', url: 'https://www.oge.gov' },
  { number: 21, layer: 'Financial Disclosures and Stock Trading', name: 'Capitol Trades', url: 'https://www.capitoltrades.com', note: 'Unofficial aggregator; always cross-check primary House or Senate filings.' },
  { number: 22, layer: 'Financial Disclosures and Stock Trading', name: 'House Stock Watcher Data Archive', url: 'https://house-stock-watcher-data.s3-us-west-2.amazonaws.com/data/all_transactions.json', note: 'Unofficial aggregator.' },
  { number: 23, layer: 'Financial Disclosures and Stock Trading', name: 'Senate Stock Watcher Data Archive', url: 'https://senate-stock-watcher-data.s3-us-west-2.amazonaws.com/aggregate/all_transactions.json', note: 'Unofficial aggregator.' },
  { number: 24, layer: 'Financial Disclosures and Stock Trading', name: 'Quiver Quantitative Application Programming Interface Documentation', url: 'https://api.quiverquant.com/docs/quickstart', note: 'Commercial paid interface.' },

  { number: 25, layer: 'Law Enforcement and Court Records', name: 'Department of Justice Press Releases', url: 'https://www.justice.gov/opa/pr' },
  { number: 26, layer: 'Law Enforcement and Court Records', name: 'Federal Bureau of Investigation Press Releases', url: 'https://www.fbi.gov/news/press-releases' },
  { number: 27, layer: 'Law Enforcement and Court Records', name: 'CourtListener Legal Archive', url: 'https://www.courtlistener.com' },
  { number: 28, layer: 'Law Enforcement and Court Records', name: 'CourtListener Application Programming Interface', url: 'https://www.courtlistener.com/api/rest/v4/' },
  { number: 29, layer: 'Law Enforcement and Court Records', name: 'Public Access to Court Electronic Records', url: 'https://pacer.uscourts.gov', note: 'Per-page fee portal; use CourtListener and the Free Law Project Public Archive as free mirrors where available.' },
  { number: 30, layer: 'Law Enforcement and Court Records', name: 'United States House Committee on Ethics Reports', url: 'https://ethics.house.gov/category/committee-reports/' },
  { number: 31, layer: 'Law Enforcement and Court Records', name: 'United States Senate Select Committee on Ethics', url: 'http://www.ethics.senate.gov' },
  { number: 32, layer: 'Law Enforcement and Court Records', name: 'Federal Election Commission Enforcement Matters Under Review', url: 'https://www.fec.gov/data/legal/search/murs/' },
  { number: 33, layer: 'Law Enforcement and Court Records', name: 'National Association of Attorneys General Multistate Settlements Database', url: 'https://www.naag.org/news-resources/research-data/multistate-settlements-database/' },

  { number: 34, layer: 'Federal Spending and Contracting', name: 'United States Spending Application Programming Interface', url: 'https://api.usaspending.gov/api/v2/' },
  { number: 35, layer: 'Federal Spending and Contracting', name: 'United States Spending Endpoint Documentation', url: 'https://api.usaspending.gov/docs/endpoints' },
  { number: 36, layer: 'Federal Spending and Contracting', name: 'United States Spending Bulk Award Data Archive', url: 'https://www.usaspending.gov/download_center/award_data_archive' },
  { number: 37, layer: 'Federal Spending and Contracting', name: 'System for Award Management Entity Interface', url: 'https://open.gsa.gov/api/entity-api/', note: 'Requires free General Services Administration account and access key.' },

  { number: 38, layer: 'Foreign Influence and Registration', name: 'Foreign Agents Registration Act Public Database', url: 'https://www.fara.gov' },
  { number: 39, layer: 'Foreign Influence and Registration', name: 'Department of Justice Foreign Agents Registration Act Unit', url: 'https://www.justice.gov/nsd-fara' },
  { number: 40, layer: 'Foreign Influence and Registration', name: 'OpenSecrets Foreign Lobby Watch', url: 'https://www.opensecrets.org/fara/' },

  { number: 41, layer: 'Presidential Pardons and Clemency', name: 'Department of Justice Office of the Pardon Attorney Clemency Statistics', url: 'https://www.justice.gov/pardon/clemency-statistics' },

  { number: 42, layer: 'Reference Data on Officials and Corporations', name: 'United States Congress Legislators Open Dataset', url: 'https://github.com/unitedstates/congress-legislators' },
  { number: 43, layer: 'Reference Data on Officials and Corporations', name: 'GovTrack Legislative Data Interface', url: 'https://www.govtrack.us/api/v2' },
  { number: 44, layer: 'Reference Data on Officials and Corporations', name: 'United States Congress Legislative Application Programming Interface', url: 'https://api.congress.gov/v3', note: 'Official successor to the retired ProPublica Congress interface.' },
  { number: 45, layer: 'Reference Data on Officials and Corporations', name: 'OpenCorporates Corporate Registry', url: 'https://opencorporates.com', note: 'Free public web search; programmatic access is commercial.' },
];

const STATUS_DEFINITIONS: { status: EntryStatus; rule: string }[] = [
  {
    status: 'allegation',
    rule: 'Applied when a watchdog complaint, legislative letter, lawsuit, or investigative report raises contested claims of unlawful conduct, undisclosed motives, or ethics breaches that have not yet resulted in a formal finding or judicial judgment.',
  },
  {
    status: 'documented fact',
    rule: 'Applied when primary public records—such as financial disclosures, signed executive actions, tax filings, Federal Election Commission reports, or United States Spending contract awards—indisputably establish that the underlying event or transaction occurred.',
  },
  {
    status: 'ongoing investigation',
    rule: 'Applied when an official oversight body, House Ethics Investigative Subcommittee, inspector general, grand jury, or enforcement agency is actively reviewing or prosecuting the matter.',
  },
  {
    status: 'official finding',
    rule: 'Applied when a government institution, Government Accountability Office audit, Office of Congressional Conduct referral, Freedom of Information Act agency response, or formal presidential clemency order enters an official determination on the public record.',
  },
  {
    status: 'court ruling',
    rule: 'Applied exclusively when a federal or state judge or appellate court has entered a judicial ruling, injunction, dismissal rationale, or sentencing order cited directly by the source.',
  },
];

export const MethodologyView: React.FC = () => {
  const [layerFilter, setLayerFilter] = useState<string>('all');
  const [sourceQuery, setSourceQuery] = useState<string>('');

  const layers = useMemo(
    () => Array.from(new Set(REFERENCE_SOURCES.map((s) => s.layer))),
    []
  );

  const visibleSources = useMemo(() => {
    const q = sourceQuery.trim().toLowerCase();
    return REFERENCE_SOURCES.filter((s) => {
      if (layerFilter !== 'all' && s.layer !== layerFilter) return false;
      if (!q) return true;
      return (
        s.name.toLowerCase().includes(q) ||
        s.layer.toLowerCase().includes(q) ||
        (s.note ?? '').toLowerCase().includes(q)
      );
    });
  }, [layerFilter, sourceQuery]);

  return (
    <section aria-labelledby="methodology-heading" className="space-y-8">
      <div className="border-b border-slate-200 pb-4">
        <p className="text-xs font-medium text-blue-700">
          Editorial Standards, Verification Rules, and Reproducibility
        </p>
        <h2 id="methodology-heading" className="font-display mt-1 text-2xl font-bold tracking-tight text-slate-900">
          How It Is Made
        </h2>
        <p className="mt-1.5 max-w-3xl text-sm leading-relaxed text-slate-600 sm:text-base">
          This project transforms verifiable investigative journalism and primary public government filings into an open,
          searchable civic database. It is built as a living registry rather than a news aggregator: every record is
          hand-verified, written in original prose with explicit attribution, and checked against live source links.
        </p>
      </div>

      {/* Two-Layer Model and Integrity Principles */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-6">
          <div className="flex items-center gap-2 text-blue-700">
            <BookOpen className="h-5 w-5" />
            <h3 className="font-display text-lg font-bold text-slate-900">Two-Layer Source Architecture</h3>
          </div>
          <div className="mt-4 space-y-4 text-sm leading-relaxed text-slate-600">
            <p>
              <strong className="font-semibold text-slate-900">Layer One — Investigative Reporting and Watchdogs:</strong>{' '}
              Every entry starts from credible investigative reporting and nonpartisan oversight documentation, including
              ProPublica, Citizens for Responsibility and Ethics in Washington, Campaign Legal Center, Government
              Executive, The Guardian, Columbia Broadcasting System News, and congressional ethics disclosures.
            </p>
            <p>
              <strong className="font-semibold text-slate-900">Layer Two — Primary Public Records:</strong>{' '}
              Whenever an entry involves campaign committees, federal procurement awards, nonprofit entities, or official
              filings, the record is cross-checked against primary government databases including the Federal Election
              Commission, United States Spending, ProPublica Nonprofit Explorer Form 990 filings, and House Ethics records.
            </p>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-6">
          <div className="flex items-center gap-2 text-blue-700">
            <ShieldCheck className="h-5 w-5" />
            <h3 className="font-display text-lg font-bold text-slate-900">Non-Negotiable Integrity Rules</h3>
          </div>
          <ul className="mt-4 space-y-2.5 text-sm leading-relaxed text-slate-600">
            <li>
              <strong className="text-slate-900">Zero Fabrication:</strong> No case, dollar figure, date, or quotation is
              entered unless verified directly inside an inspected source file.
            </li>
            <li>
              <strong className="text-slate-900">Live Link Verification:</strong> Every entry carries at least one live
              source hyperlink confirmed returning Hypertext Transfer Protocol status 200 by{' '}
              <span className="font-mono-tabular text-slate-900">tools/validate.py</span>.
            </li>
            <li>
              <strong className="text-slate-900">Original Summaries With Attribution:</strong> Summaries are written in
              plain original prose citing the reporting organization or court by name and linking directly to the work.
            </li>
            <li>
              <strong className="text-slate-900">Presumption of Innocence:</strong> Allegations are explicitly labeled as
              allegations. Inclusion is not a finding of wrongdoing; named individuals are presumed innocent until a court
              rules otherwise.
            </li>
          </ul>
        </div>
      </div>

      {/* Status Label Governance Table */}
      <div className="rounded-xl border border-slate-200 bg-white p-6">
        <h3 className="font-display text-xl font-bold text-slate-900">Status Label Rules</h3>
        <p className="mt-1 text-sm text-slate-500">
          Every entry carries exactly one of five standardized status labels reflecting how the primary source itself
          characterizes the record.
        </p>
        <div className="mt-5 divide-y divide-slate-200 border-t border-b border-slate-200">
          {STATUS_DEFINITIONS.map((item) => (
            <div key={item.status} className="grid gap-2 py-4 sm:grid-cols-12 sm:items-baseline">
              <div className={`font-mono-tabular flex items-center gap-2 text-sm font-bold sm:col-span-3 ${getStatusAccentClass(item.status)}`}>
                <span
                  className="inline-block h-2.5 w-2.5 shrink-0 rounded-xs"
                  style={{ backgroundColor: getStatusMarkerColor(item.status) }}
                />
                <span>{item.status}</span>
              </div>
              <p className="text-sm leading-relaxed text-slate-600 sm:col-span-9">{item.rule}</p>
            </div>
          ))}
        </div>
        <p className="mt-3 text-xs text-slate-500">
          Permitted statuses tracked in schema validation: {ALL_STATUSES.join(', ')}.
        </p>
      </div>

      {/* Reproducible Validation and Contribution Workflow */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-7">
          <div className="flex items-center gap-2 text-slate-900">
            <Terminal className="h-5 w-5 text-blue-700" />
            <h3 className="font-display text-lg font-bold">Repeatable Process for Adding and Validating Entries</h3>
          </div>
          <ol className="mt-4 list-decimal space-y-2.5 pl-5 text-sm leading-relaxed text-slate-600">
            <li>
              Read the Layer One investigative report or official statement completely and confirm the event date is
              January 20, 2025 or later. Where the report documents no single event date — for ongoing, cumulative, or
              previously unreported conduct — use the date of the report.
            </li>
            <li>
              Cross-check financial figures, committee names, or federal contracts against Layer Two primary databases
              such as United States Spending or the Federal Election Commission.
            </li>
            <li>
              Append the structured record to <span className="font-mono-tabular text-slate-900">data/entries.json</span>{' '}
              including <span className="font-mono-tabular text-slate-900">status_basis</span> and, when a dollar figure
              appears, <span className="font-mono-tabular text-slate-900">amount_basis</span>, then regenerate{' '}
              <span className="font-mono-tabular text-slate-900">data/entries.csv</span>.
            </li>
            <li>
              When a source reports a dollar figure as a range, record the documented lower bound of the range as the
              amount and state the full range in the basis.
            </li>
            <li>
              Run <span className="font-mono-tabular text-slate-900">python3 tools/validate.py</span> to verify schema
              compliance, file parity, and live Hypertext Transfer Protocol status 200 for every source hyperlink.
            </li>
            <li>
              Rebuild the static standalone bundle via{' '}
              <span className="font-mono-tabular text-slate-900">npm run build && node scripts/make_standalone.mjs</span>{' '}
              to publish an updated zero-server page in <span className="font-mono-tabular text-slate-900">docs/index.html</span>.
            </li>
          </ol>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-5">
          <p className="text-xs font-semibold text-blue-700">
            Open Graph Social Share Card · poidh Bounty Number 1577
          </p>
          <h3 className="font-display mt-1 text-lg font-bold text-slate-900">
            Public Share Graphic
          </h3>
          <div className="mt-3 overflow-hidden rounded-lg border border-slate-200">
            <img
              src="/src/assets/images/og-image.jpg"
              alt="American Political Corruption Tracker Open Graph share card showing poidh bounty 1577 stamp and United States Capitol engraving"
              referrerPolicy="no-referrer"
              className="w-full object-cover"
            />
          </div>
          <p className="mt-3 text-xs leading-relaxed text-slate-500">
            Configured in Open Graph and social card image metadata for public sharing and bounty attribution at{' '}
            <a
              href="https://poidh.xyz/base/bounty/1577"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-blue-700 underline underline-offset-2"
            >
              poidh Bounty Number 1577
            </a>
            .
          </p>
        </div>
      </div>

      {/* Complete 45-Source Directory */}
      <div className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex flex-col gap-4 border-b border-slate-200 pb-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h3 className="font-display text-xl font-bold text-slate-900">
              Complete Directory of Forty-Five Reference Sources
            </h3>
            <p className="mt-1 text-sm text-slate-500">
              All watchdog reporting outlets and primary government public-record repositories used to maintain the tracker.
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                aria-label="Search reference sources"
                value={sourceQuery}
                onChange={(e) => setSourceQuery(e.target.value)}
                placeholder="Search source name..."
                className="w-full rounded-lg border border-slate-200 bg-slate-50 py-1.5 pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:outline-none sm:w-56"
              />
            </div>

            <div>
              <label htmlFor="source-layer-filter" className="sr-only">
                Filter Layer
              </label>
              <select
                id="source-layer-filter"
                value={layerFilter}
                onChange={(e) => setLayerFilter(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-sm text-slate-900"
              >
                <option value="all">All Forty-Five Sources</option>
                {layers.map((layer) => (
                  <option key={layer} value={layer}>
                    {layer}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <div className="mt-4 divide-y divide-slate-200">
          {visibleSources.length === 0 ? (
            <div className="py-10 text-center text-sm text-slate-500">
              No reference sources matched your current filter.
            </div>
          ) : (
            visibleSources.map((src) => (
              <div key={src.number} className="grid gap-2 py-3 sm:grid-cols-12 sm:items-baseline">
                <div className="font-mono-tabular text-xs font-semibold text-slate-400 sm:col-span-1">
                  {src.number}.
                </div>
                <div className="text-xs font-semibold text-slate-600 sm:col-span-3">
                  {src.layer}
                </div>
                <div className="sm:col-span-8">
                  <a
                    href={src.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-700 underline underline-offset-2 hover:text-blue-900"
                  >
                    {src.name}
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                  {src.note && <p className="mt-0.5 text-xs text-slate-500">{src.note}</p>}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </section>
  );
};
