import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { ExternalLink, ArrowUpRight } from 'lucide-react';
import {
  ALL_CATEGORIES,
  ALL_STATUSES,
  type Category,
  type EntryStatus,
  type TrackerEntry,
} from '../types';
import {
  formatCurrency,
  formatFullDate,
  formatMonthYear,
  getStatusAccentClass,
  getStatusMarkerColor,
} from '../utils/formatters';

interface TimelineViewProps {
  entries: TrackerEntry[];
  onInspectEntry: (entry: TrackerEntry) => void;
  onSelectPerson: (personName: string) => void;
}

export const TimelineView: React.FC<TimelineViewProps> = ({
  entries,
  onInspectEntry,
  onSelectPerson,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<Category | 'all'>('all');
  const [selectedStatus, setSelectedStatus] = useState<EntryStatus | 'all'>('all');
  const [selectedMonth, setSelectedMonth] = useState<string | 'all'>('all');
  const [hoveredMonth, setHoveredMonth] = useState<string | null>(null);
  const [order, setOrder] = useState<'chronological' | 'reverse'>('reverse');

  const filtered = useMemo(() => {
    return entries.filter((e) => {
      if (selectedCategory !== 'all' && e.category !== selectedCategory) return false;
      if (selectedStatus !== 'all' && e.status !== selectedStatus) return false;
      return true;
    });
  }, [entries, selectedCategory, selectedStatus]);

  const monthBuckets = useMemo(() => {
    const map = new Map<
      string,
      { month: string; total: number; byStatus: Record<EntryStatus, number> }
    >();
    for (const e of filtered) {
      const ym = e.date.slice(0, 7);
      let bucket = map.get(ym);
      if (!bucket) {
        bucket = {
          month: ym,
          total: 0,
          byStatus: {
            allegation: 0,
            'documented fact': 0,
            'ongoing investigation': 0,
            'official finding': 0,
            'court ruling': 0,
          },
        };
        map.set(ym, bucket);
      }
      bucket.total += 1;
      bucket.byStatus[e.status] += 1;
    }
    return Array.from(map.values()).sort((a, b) => a.month.localeCompare(b.month));
  }, [filtered]);

  const maxBucketCount = useMemo(
    () => Math.max(1, ...monthBuckets.map((b) => b.total)),
    [monthBuckets]
  );

  const activeTooltipBucket = useMemo(() => {
    const target = hoveredMonth || (selectedMonth !== 'all' ? selectedMonth : null);
    if (!target) return null;
    return monthBuckets.find((b) => b.month === target) || null;
  }, [hoveredMonth, selectedMonth, monthBuckets]);

  const groupedByMonth = useMemo(() => {
    const groups = new Map<string, TrackerEntry[]>();
    const base =
      selectedMonth === 'all' ? filtered : filtered.filter((e) => e.date.startsWith(selectedMonth));
    const ordered = [...base].sort((a, b) =>
      order === 'chronological'
        ? a.date.localeCompare(b.date) || a.id.localeCompare(b.id)
        : b.date.localeCompare(a.date) || a.id.localeCompare(b.id)
    );
    for (const e of ordered) {
      const ym = e.date.slice(0, 7);
      const arr = groups.get(ym) || [];
      arr.push(e);
      groups.set(ym, arr);
    }
    return Array.from(groups.entries());
  }, [filtered, selectedMonth, order]);

  return (
    <section aria-labelledby="timeline-heading" className="space-y-6">
      <div className="flex flex-col gap-2 border-b border-slate-200 pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium text-blue-700">
            Chronological Progression · January 20, 2025 to Present
          </p>
          <h2 id="timeline-heading" className="font-display mt-1 text-2xl font-bold tracking-tight text-slate-900">
            Case Progression Timeline
          </h2>
        </div>
        <p className="font-mono-tabular text-xs text-slate-500 sm:text-sm">
          {filtered.length} records across {monthBuckets.length} documented months
        </p>
      </div>

      {/* Filter Bar */}
      <div className="grid gap-4 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-3">
        <div>
          <label htmlFor="timeline-category" className="block text-xs font-semibold text-slate-600">
            Filter by Category
          </label>
          <select
            id="timeline-category"
            value={selectedCategory}
            onChange={(e) => {
              setSelectedCategory(e.target.value as Category | 'all');
              setSelectedMonth('all');
            }}
            className="mt-1.5 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none"
          >
            <option value="all">All Categories</option>
            {ALL_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="timeline-status" className="block text-xs font-semibold text-slate-600">
            Filter by Status
          </label>
          <select
            id="timeline-status"
            value={selectedStatus}
            onChange={(e) => {
              setSelectedStatus(e.target.value as EntryStatus | 'all');
              setSelectedMonth('all');
            }}
            className="mt-1.5 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none"
          >
            <option value="all">All Status Labels</option>
            {ALL_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="timeline-order" className="block text-xs font-semibold text-slate-600">
            Reading Direction
          </label>
          <select
            id="timeline-order"
            value={order}
            onChange={(e) => setOrder(e.target.value as 'chronological' | 'reverse')}
            className="mt-1.5 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none"
          >
            <option value="reverse">Most Recent Month First</option>
            <option value="chronological">Chronological From January 2025</option>
          </select>
        </div>
      </div>

      {/* Interactive Stacked Status Chart */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 pb-4">
          <div>
            <h3 className="font-display text-lg font-bold text-slate-900">
              Monthly Case Progression Stacked by Status
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">
              Hover any month column to inspect status composition, or click a column to isolate that month.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
            {ALL_STATUSES.map((st) => (
              <span key={`leg-${st}`} className="inline-flex items-center gap-1.5 text-slate-600">
                <span
                  className="inline-block h-2.5 w-2.5 rounded-xs"
                  style={{ backgroundColor: getStatusMarkerColor(st) }}
                  aria-hidden="true"
                />
                {st}
              </span>
            ))}
          </div>
        </div>

        {/* Dynamic Month Inspector Strip */}
        <div className="mt-3 flex min-h-[36px] flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-50 px-3.5 py-2 text-xs">
          {activeTooltipBucket ? (
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className="font-semibold text-slate-900">
                {formatMonthYear(activeTooltipBucket.month)} — {activeTooltipBucket.total} records:
              </span>
              {ALL_STATUSES.filter((st) => activeTooltipBucket.byStatus[st] > 0).map((st) => (
                <span key={`tt-${st}`} className={`font-medium ${getStatusAccentClass(st)}`}>
                  {activeTooltipBucket.byStatus[st]} {st}
                </span>
              ))}
            </div>
          ) : (
            <span className="text-slate-500">
              Displaying all {monthBuckets.length} documented months from January 2025 to December 2026.
            </span>
          )}
          {selectedMonth !== 'all' && (
            <button
              type="button"
              onClick={() => setSelectedMonth('all')}
              className="font-semibold text-blue-700 underline underline-offset-4"
            >
              Clear Month Filter
            </button>
          )}
        </div>

        <div className="mt-4 overflow-x-auto pb-2">
          <div className="relative min-w-[640px]">
            <div className="flex items-end gap-2 border-b border-slate-300 pt-4" style={{ height: 185 }}>
              {monthBuckets.map((bucket) => {
                const isSelected = selectedMonth === bucket.month;
                const isDimmed = selectedMonth !== 'all' && !isSelected;
                const totalHeightPx = Math.max(10, Math.round((bucket.total / maxBucketCount) * 145));

                return (
                  <button
                    key={bucket.month}
                    type="button"
                    onMouseEnter={() => setHoveredMonth(bucket.month)}
                    onMouseLeave={() => setHoveredMonth(null)}
                    onClick={() => setSelectedMonth(isSelected ? 'all' : bucket.month)}
                    className={`group flex flex-1 flex-col items-center justify-end transition-opacity focus:outline-none ${
                      isDimmed ? 'opacity-35 hover:opacity-80' : 'opacity-100'
                    }`}
                  >
                    <span className="font-mono-tabular mb-1 text-[11px] font-semibold text-slate-500 group-hover:text-slate-900">
                      {bucket.total}
                    </span>
                    <div
                      className={`flex w-full flex-col-reverse overflow-hidden rounded-t-xs transition-transform ${
                        isSelected ? 'ring-2 ring-blue-700 ring-offset-1' : 'group-hover:scale-y-[1.03]'
                      }`}
                      style={{ height: `${totalHeightPx}px` }}
                    >
                      {ALL_STATUSES.map((st) => {
                        const cnt = bucket.byStatus[st];
                        if (cnt === 0) return null;
                        const pct = (cnt / bucket.total) * 100;
                        return (
                          <div
                            key={`${bucket.month}-${st}`}
                            style={{
                              height: `${pct}%`,
                              backgroundColor: getStatusMarkerColor(st),
                            }}
                          />
                        );
                      })}
                    </div>
                  </button>
                );
              })}
            </div>
            <div className="mt-2 flex gap-2">
              {monthBuckets.map((bucket) => (
                <div
                  key={`lbl-${bucket.month}`}
                  className="font-mono-tabular flex-1 text-center text-[10px] text-slate-500"
                >
                  {bucket.month}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Chronological Case Cards */}
      <div className="space-y-8">
        {groupedByMonth.map(([monthKey, items]) => (
          <div key={monthKey} className="space-y-4">
            <div className="flex items-baseline justify-between border-b border-slate-200 pb-2.5">
              <h3 className="font-display text-xl font-bold text-slate-900">
                {formatMonthYear(monthKey)}
              </h3>
              <span className="font-mono-tabular text-xs font-medium text-slate-500">
                {items.length} {items.length === 1 ? 'record' : 'records'}
              </span>
            </div>

            <div className="relative space-y-4 border-l border-slate-200 pl-5 sm:pl-7">
              {items.map((entry) => (
                <motion.article
                  key={`tl-${entry.id}`}
                  initial={{ opacity: 0, x: -4 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.16 }}
                  className="relative rounded-xl border border-slate-200 bg-white p-4 transition-colors hover:border-blue-300 sm:p-5"
                >
                  <span
                    className="absolute top-6 -left-[25px] h-2.5 w-2.5 rounded-xs border border-slate-50 sm:-left-[33px]"
                    style={{ backgroundColor: getStatusMarkerColor(entry.status) }}
                    aria-hidden="true"
                  />

                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                      <time dateTime={entry.date} className="font-mono-tabular font-semibold text-slate-900">
                        {formatFullDate(entry.date)}
                      </time>
                      <span className="text-slate-300">·</span>
                      <span className="font-mono-tabular text-slate-500">{entry.id}</span>
                      <span className="text-slate-300">·</span>
                      <span className="text-slate-600">{entry.category}</span>
                      <span className="text-slate-300">·</span>
                      <span className={`font-semibold ${getStatusAccentClass(entry.status)}`}>
                        {entry.status}
                      </span>
                    </div>

                    {entry.amount_usd !== null && (
                      <span className="font-mono-tabular font-bold text-blue-700">
                        {formatCurrency(entry.amount_usd)}
                      </span>
                    )}
                  </div>

                  <div className="mt-2 flex items-start justify-between gap-3">
                    <h4 className="font-display text-base font-bold text-slate-900 sm:text-lg">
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
                    {entry.summary}
                  </p>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5 text-xs">
                    <div className="flex flex-wrap gap-x-2 text-slate-600">
                      {entry.persons.map((p, idx) => (
                        <React.Fragment key={`tlp-${entry.id}-${p.name}`}>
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
                      {entry.sources.map((src, sIdx) => (
                        <a
                          key={`tls-${entry.id}-${sIdx}`}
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
                </motion.article>
              ))}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
};
