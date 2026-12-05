import React, { useMemo, useState } from 'react';
import { ExternalLink, DollarSign, Landmark, Building2, FileText, ArrowUpRight } from 'lucide-react';
import {
  ALL_CATEGORIES,
  type Category,
  type Layer2Dataset,
  type TrackerEntry,
} from '../types';
import {
  expandFormalEntityName,
  formatCurrency,
  formatFullDate,
  formatSpelledOutMagnitude,
  getStatusAccentClass,
} from '../utils/formatters';

interface FollowTheMoneyViewProps {
  entries: TrackerEntry[];
  layer2: Layer2Dataset;
  onInspectEntry: (entry: TrackerEntry) => void;
  onSelectPerson: (personName: string) => void;
  onSelectOrganization: (orgName: string) => void;
}

type MoneyTab = 'cases' | 'fec' | 'contracts' | 'nonprofits';

export const FollowTheMoneyView: React.FC<FollowTheMoneyViewProps> = ({
  entries,
  layer2,
  onInspectEntry,
  onSelectPerson,
  onSelectOrganization,
}) => {
  const [activeTab, setActiveTab] = useState<MoneyTab>('cases');
  const [categoryFilter, setCategoryFilter] = useState<Category | 'all'>('all');

  const monetaryEntries = useMemo(() => {
    return entries
      .filter((e) => e.amount_usd !== null && (categoryFilter === 'all' || e.category === categoryFilter))
      .sort((a, b) => (b.amount_usd ?? 0) - (a.amount_usd ?? 0));
  }, [entries, categoryFilter]);

  const topTenFinancialBars = useMemo(() => {
    const top = monetaryEntries.slice(0, 10);
    const maxLog = top.length > 0 ? Math.log10(Math.max(10, top[0].amount_usd ?? 10)) : 1;
    return top.map((e) => {
      const val = e.amount_usd ?? 0;
      const pct = Math.max(12, Math.round((Math.log10(Math.max(10, val)) / maxLog) * 100));
      return { entry: e, widthPct: pct };
    });
  }, [monetaryEntries]);

  const totalUsaSpendingAwards = useMemo(() => {
    return layer2.usaspending_awards.reduce((acc, row) => acc + row.amount_usd, 0);
  }, [layer2]);

  const totalFecDisbursements = useMemo(() => {
    return layer2.fec_committees.reduce((acc, row) => acc + row.disbursements, 0);
  }, [layer2]);

  const topActorsByMoneyCount = useMemo(() => {
    const map = new Map<
      string,
      { name: string; count: number; maxSingle: number; kind: 'person' | 'organization' }
    >();
    for (const e of entries) {
      if (e.amount_usd === null) continue;
      for (const p of e.persons) {
        const cur = map.get(`p:${p.name}`) || {
          name: p.name,
          count: 0,
          maxSingle: 0,
          kind: 'person' as const,
        };
        cur.count += 1;
        cur.maxSingle = Math.max(cur.maxSingle, e.amount_usd);
        map.set(`p:${p.name}`, cur);
      }
      for (const o of e.organizations) {
        const cur = map.get(`o:${o}`) || {
          name: o,
          count: 0,
          maxSingle: 0,
          kind: 'organization' as const,
        };
        cur.count += 1;
        cur.maxSingle = Math.max(cur.maxSingle, e.amount_usd);
        map.set(`o:${o}`, cur);
      }
    }
    return Array.from(map.values())
      .sort((a, b) => b.count - a.count || b.maxSingle - a.maxSingle)
      .slice(0, 12);
  }, [entries]);

  return (
    <section aria-labelledby="money-heading" className="space-y-6">
      <div className="border-b border-slate-200 pb-4">
        <p className="text-xs font-medium text-blue-700">
          Two-Layer Financial Audit · Primary Government Filings Cross-Referenced
        </p>
        <h2 id="money-heading" className="font-display mt-1 text-2xl font-bold tracking-tight text-slate-900">
          Follow the Money
        </h2>
        <p className="mt-1.5 max-w-3xl text-sm leading-relaxed text-slate-600 sm:text-base">
          Every entry carrying a sourced United States Dollar figure is cross-referenced against Layer Two primary
          government records: Federal Election Commission committee summaries, United States Spending prime contract
          awards, and Internal Revenue Service Form 990 nonprofit tax filings.
        </p>
      </div>

      {/* Summary Metric Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-semibold text-slate-500">Cases With Sourced Figures</p>
          <p className="font-mono-tabular mt-2 text-3xl font-bold text-slate-900">
            {entries.filter((e) => e.amount_usd !== null).length}
          </p>
          <p className="mt-1 text-xs text-slate-500">Every figure cites its exact record basis</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-semibold text-slate-500">Federal Election Commission Disbursements</p>
          <p className="font-mono-tabular mt-2 text-2xl font-bold text-blue-700">
            {formatCurrency(totalFecDisbursements)}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            2026 cycle across {layer2.fec_committees.length} tracked committees
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-semibold text-slate-500">United States Spending Prime Awards</p>
          <p className="font-mono-tabular mt-2 text-2xl font-bold text-slate-900">
            {formatCurrency(totalUsaSpendingAwards)}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Across {layer2.usaspending_awards.length} awards since January 20, 2025
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-semibold text-slate-500">Nonprofit Form 990 Revenue</p>
          <p className="font-mono-tabular mt-2 text-2xl font-bold text-slate-900">
            {formatCurrency(layer2.nonprofits.reduce((acc, n) => acc + n.totrevenue, 0))}
          </p>
          <p className="mt-1 text-xs text-slate-500">Tax year 2024 aligned policy nonprofits</p>
        </div>
      </div>

      {/* Comparative Visual Bar Chart of Largest Monetary Records */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-200 pb-3">
          <div>
            <h3 className="font-display text-lg font-bold text-slate-900">
              Largest Sourced Financial Records (Logarithmic Magnitude Scale)
            </h3>
            <p className="text-xs text-slate-500">
              Comparing the top ten records in the current filter on a logarithmic scale so multi-million and multi-billion figures remain readable side by side.
            </p>
          </div>
          <span className="font-mono-tabular text-xs text-slate-400">Click any bar to inspect full dossier</span>
        </div>

        <div className="mt-4 space-y-2">
          {topTenFinancialBars.map(({ entry, widthPct }) => (
            <button
              key={`bar-${entry.id}`}
              type="button"
              onClick={() => onInspectEntry(entry)}
              className="group block w-full rounded-lg p-2 text-left transition-colors hover:bg-slate-50"
            >
              <div className="flex items-baseline justify-between gap-3 text-xs">
                <span className="truncate font-semibold text-slate-800 group-hover:text-blue-700">
                  {entry.title}
                </span>
                <span className="font-mono-tabular shrink-0 font-bold text-blue-700">
                  {formatCurrency(entry.amount_usd!)}
                </span>
              </div>
              <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-slate-900 transition-colors group-hover:bg-blue-700"
                  style={{ width: `${widthPct}%` }}
                />
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Frequently Appearing Actors */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
        <h3 className="font-display text-lg font-bold text-slate-900">
          Most Frequent Actors in Sourced Financial Entries
        </h3>
        <p className="mt-1 text-xs text-slate-500">
          Select any person or organization to open their full case history and network connections. Because lawsuit demands,
          federal contracts, and disclosure asset bands measure distinct financial streams, amounts are presented per record rather than summed across dissimilar categories.
        </p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {topActorsByMoneyCount.map((actor) => (
            <button
              key={`${actor.kind}-${actor.name}`}
              type="button"
              onClick={() =>
                actor.kind === 'person' ? onSelectPerson(actor.name) : onSelectOrganization(actor.name)
              }
              className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-left transition-colors hover:border-blue-600 hover:bg-white"
            >
              <div className="min-w-0 pr-3">
                <p className="truncate text-sm font-semibold text-slate-900">{actor.name}</p>
                <p className="text-xs text-slate-500">
                  {actor.kind === 'person' ? 'Named Individual' : 'Organization or Agency'} · Peak record{' '}
                  <span className="font-mono-tabular text-slate-800">{formatCurrency(actor.maxSingle)}</span>
                </p>
              </div>
              <span className="font-mono-tabular shrink-0 text-sm font-bold text-blue-700">
                {actor.count} {actor.count === 1 ? 'case' : 'cases'}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Sub-navigation Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        <button
          type="button"
          onClick={() => setActiveTab('cases')}
          className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${
            activeTab === 'cases'
              ? 'bg-slate-900 text-white'
              : 'border border-slate-200 bg-white text-slate-600 hover:text-slate-900'
          }`}
        >
          <DollarSign className="h-4 w-4" />
          Sourced Case Figures ({entries.filter((e) => e.amount_usd !== null).length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('fec')}
          className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${
            activeTab === 'fec'
              ? 'bg-slate-900 text-white'
              : 'border border-slate-200 bg-white text-slate-600 hover:text-slate-900'
          }`}
        >
          <Landmark className="h-4 w-4" />
          Federal Election Commission Committees ({layer2.fec_committees.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('contracts')}
          className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${
            activeTab === 'contracts'
              ? 'bg-slate-900 text-white'
              : 'border border-slate-200 bg-white text-slate-600 hover:text-slate-900'
          }`}
        >
          <Building2 className="h-4 w-4" />
          United States Spending Contracts ({layer2.usaspending_awards.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('nonprofits')}
          className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${
            activeTab === 'nonprofits'
              ? 'bg-slate-900 text-white'
              : 'border border-slate-200 bg-white text-slate-600 hover:text-slate-900'
          }`}
        >
          <FileText className="h-4 w-4" />
          Internal Revenue Service Form 990 Filings ({layer2.nonprofits.length})
        </button>
      </div>

      {/* Tab Content */}
      {activeTab === 'cases' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-slate-600">
              Sorted from largest documented dollar amount to smallest.
            </p>
            <div>
              <label htmlFor="money-cat-filter" className="mr-2 text-xs font-semibold text-slate-600">
                Category:
              </label>
              <select
                id="money-cat-filter"
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value as Category | 'all')}
                className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-900"
              >
                <option value="all">All Categories</option>
                {ALL_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
            {monetaryEntries.map((entry) => (
              <div key={`money-${entry.id}`} className="p-5 transition-colors hover:bg-slate-50/70">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-baseline sm:justify-between">
                  <div className="flex flex-wrap items-center gap-x-2.5 text-xs">
                    <span className="font-mono-tabular font-semibold text-slate-900">{entry.id}</span>
                    <span className="text-slate-300">·</span>
                    <span className="font-mono-tabular text-slate-500">{formatFullDate(entry.date)}</span>
                    <span className="text-slate-300">·</span>
                    <span className="text-slate-600">{entry.category}</span>
                    <span className="text-slate-300">·</span>
                    <span className={`font-semibold ${getStatusAccentClass(entry.status)}`}>{entry.status}</span>
                  </div>
                  <div className="text-right">
                    <span className="font-mono-tabular text-lg font-bold text-blue-700">
                      {formatCurrency(entry.amount_usd!)}
                    </span>
                    <p className="text-[11px] text-slate-500">{formatSpelledOutMagnitude(entry.amount_usd!)}</p>
                  </div>
                </div>

                <div className="mt-2 flex items-start justify-between gap-3">
                  <h4 className="font-display text-lg font-bold text-slate-900">
                    <button
                      type="button"
                      onClick={() => onInspectEntry(entry)}
                      className="text-left hover:text-blue-700"
                    >
                      {entry.title}
                    </button>
                  </h4>
                  <button
                    type="button"
                    onClick={() => onInspectEntry(entry)}
                    aria-label={`Inspect dossier for ${entry.id}`}
                    className="shrink-0 rounded-md border border-slate-200 p-1.5 text-slate-500 hover:border-blue-600 hover:text-blue-700"
                  >
                    <ArrowUpRight className="h-4 w-4" />
                  </button>
                </div>

                <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                  <strong className="font-semibold text-slate-800">Basis of Figure: </strong>
                  {entry.amount_basis}
                </p>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex flex-wrap gap-x-2 text-slate-600">
                    {entry.persons.map((p, idx) => (
                      <React.Fragment key={`mp-${entry.id}-${p.name}`}>
                        <button
                          type="button"
                          onClick={() => onSelectPerson(p.name)}
                          className="font-medium text-slate-900 underline decoration-slate-300 underline-offset-2 hover:text-blue-700"
                        >
                          {p.name}
                        </button>
                        {idx < entry.persons.length - 1 && <span>,</span>}
                      </React.Fragment>
                    ))}
                  </div>
                  <div className="flex flex-wrap gap-3">
                    {entry.sources.map((src, idx) => (
                      <a
                        key={`ms-${entry.id}-${idx}`}
                        href={src.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-medium text-blue-700 underline underline-offset-2 hover:text-blue-900"
                      >
                        {src.name}
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'fec' && (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <th className="px-4 py-3">Committee Name</th>
                <th className="px-4 py-3">Committee Identifier</th>
                <th className="px-4 py-3">Election Cycle</th>
                <th className="px-4 py-3 text-right">Total Receipts</th>
                <th className="px-4 py-3 text-right">Total Disbursements</th>
                <th className="px-4 py-3 text-right">Ending Cash on Hand</th>
                <th className="px-4 py-3">Primary Filing</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {layer2.fec_committees.map((c) => (
                <tr key={c.committee_id} className="hover:bg-slate-50">
                  <td className="px-4 py-3.5 font-semibold text-slate-900">
                    {expandFormalEntityName(c.name)}
                  </td>
                  <td className="font-mono-tabular px-4 py-3.5 text-slate-500">{c.committee_id}</td>
                  <td className="font-mono-tabular px-4 py-3.5 text-slate-500">{c.cycle}</td>
                  <td className="font-mono-tabular px-4 py-3.5 text-right text-slate-900">{formatCurrency(c.receipts)}</td>
                  <td className="font-mono-tabular px-4 py-3.5 text-right font-semibold text-blue-700">
                    {formatCurrency(c.disbursements)}
                  </td>
                  <td className="font-mono-tabular px-4 py-3.5 text-right text-slate-900">
                    {formatCurrency(c.cash_on_hand_end_period)}
                  </td>
                  <td className="px-4 py-3.5">
                    <a
                      href={c.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-medium text-blue-700 underline underline-offset-2 hover:text-blue-900"
                    >
                      Federal Election Commission Record
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {activeTab === 'contracts' && (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <th className="px-4 py-3">Recipient Name</th>
                <th className="px-4 py-3">Awarding Federal Agency</th>
                <th className="px-4 py-3">Award Identifier</th>
                <th className="px-4 py-3">Start Date</th>
                <th className="px-4 py-3 text-right">Award Amount</th>
                <th className="px-4 py-3">Primary Record</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {[...layer2.usaspending_awards]
                .sort((a, b) => b.amount_usd - a.amount_usd)
                .map((a) => (
                  <tr key={a.award_id} className="hover:bg-slate-50">
                    <td className="px-4 py-3.5 font-semibold text-slate-900">
                      {expandFormalEntityName(a.recipient_name)}
                    </td>
                    <td className="px-4 py-3.5 text-slate-600">{a.agency}</td>
                    <td className="font-mono-tabular px-4 py-3.5 text-xs text-slate-500">{a.award_id}</td>
                    <td className="font-mono-tabular px-4 py-3.5 text-slate-500">{formatFullDate(a.start_date)}</td>
                    <td className="font-mono-tabular px-4 py-3.5 text-right font-semibold text-blue-700">
                      {formatCurrency(a.amount_usd)}
                    </td>
                    <td className="px-4 py-3.5">
                      <a
                        href={a.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-medium text-blue-700 underline underline-offset-2 hover:text-blue-900"
                      >
                        United States Spending Award
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      )}

      {activeTab === 'nonprofits' && (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <th className="px-4 py-3">Organization Name</th>
                <th className="px-4 py-3">Employer Identification Number</th>
                <th className="px-4 py-3">Tax Year</th>
                <th className="px-4 py-3 text-right">Total Revenue</th>
                <th className="px-4 py-3 text-right">Functional Expenses</th>
                <th className="px-4 py-3">Form 990 Record</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {layer2.nonprofits.map((np) => (
                <tr key={np.ein} className="hover:bg-slate-50">
                  <td className="px-4 py-3.5 font-semibold text-slate-900">{np.name}</td>
                  <td className="font-mono-tabular px-4 py-3.5 text-slate-500">{np.ein}</td>
                  <td className="font-mono-tabular px-4 py-3.5 text-slate-500">{np.tax_prd_yr}</td>
                  <td className="font-mono-tabular px-4 py-3.5 text-right font-semibold text-slate-900">
                    {formatCurrency(np.totrevenue)}
                  </td>
                  <td className="font-mono-tabular px-4 py-3.5 text-right text-slate-500">
                    {formatCurrency(np.totfuncexpns)}
                  </td>
                  <td className="px-4 py-3.5">
                    <a
                      href={np.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-medium text-blue-700 underline underline-offset-2 hover:text-blue-900"
                    >
                      ProPublica Nonprofit Explorer
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
};
