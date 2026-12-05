import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  Search,
  ExternalLink,
  RotateCcw,
  ArrowUpDown,
  LayoutGrid,
  Table2,
  ArrowUpRight,
} from 'lucide-react';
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
  getStatusAccentClass,
  getStatusMarkerColor,
} from '../utils/formatters';

interface RegistryViewProps {
  entries: TrackerEntry[];
  externalStatusFilter?: EntryStatus | 'all';
  onStatusFilterChange?: (status: EntryStatus | 'all') => void;
  onInspectEntry: (entry: TrackerEntry) => void;
  onSelectPerson: (personName: string) => void;
  onSelectOrganization: (orgName: string) => void;
}

type SortOption = 'date-desc' | 'date-asc' | 'amount-desc';

export const RegistryView: React.FC<RegistryViewProps> = ({
  entries,
  externalStatusFilter,
  onStatusFilterChange,
  onInspectEntry,
  onSelectPerson,
  onSelectOrganization,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<Category | 'all'>('all');
  const [selectedStatus, setSelectedStatus] = useState<EntryStatus | 'all'>(
    externalStatusFilter ?? 'all'
  );
  const [selectedYear, setSelectedYear] = useState<'all' | '2025' | '2026'>('all');
  const [sortBy, setSortBy] = useState<SortOption>('date-desc');
  const [viewMode, setViewMode] = useState<'cards' | 'table'>('cards');
  const [showAllRows, setShowAllRows] = useState(false);

  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (externalStatusFilter !== undefined) {
      setSelectedStatus(externalStatusFilter);
    }
  }, [externalStatusFilter]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (
        event.key === '/' &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'SELECT'
      ) {
        event.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const categoryCounts = useMemo(() => {
    const map = new Map<Category, number>();
    for (const c of ALL_CATEGORIES) map.set(c, 0);
    for (const e of entries) {
      map.set(e.category, (map.get(e.category) || 0) + 1);
    }
    return map;
  }, [entries]);

  const filteredEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = entries.filter((entry) => {
      if (selectedCategory !== 'all' && entry.category !== selectedCategory) return false;
      if (selectedStatus !== 'all' && entry.status !== selectedStatus) return false;
      if (selectedYear !== 'all' && !entry.date.startsWith(selectedYear)) return false;

      if (!q) return true;
      const haystacks = [
        entry.id,
        entry.title,
        entry.summary,
        entry.category,
        entry.status,
        entry.status_basis,
        entry.amount_basis ?? '',
        ...entry.persons.map((p) => `${p.name} ${p.role}`),
        ...entry.organizations,
        ...entry.sources.map((s) => s.name),
      ];
      return haystacks.some((h) => h.toLowerCase().includes(q));
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'date-desc') {
        return b.date.localeCompare(a.date) || b.id.localeCompare(a.id);
      }
      if (sortBy === 'date-asc') {
        return a.date.localeCompare(b.date) || a.id.localeCompare(b.id);
      }
      const amtA = a.amount_usd ?? -1;
      const amtB = b.amount_usd ?? -1;
      if (amtB !== amtA) return amtB - amtA;
      return b.date.localeCompare(a.date);
    });
  }, [entries, searchQuery, selectedCategory, selectedStatus, selectedYear, sortBy]);

  const visibleEntries = showAllRows ? filteredEntries : filteredEntries.slice(0, 24);

  const handleStatusChange = (val: EntryStatus | 'all') => {
    setSelectedStatus(val);
    onStatusFilterChange?.(val);
  };

  const resetFilters = () => {
    setSearchQuery('');
    setSelectedCategory('all');
    handleStatusChange('all');
    setSelectedYear('all');
    setSortBy('date-desc');
  };

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    selectedCategory !== 'all' ||
    selectedStatus !== 'all' ||
    selectedYear !== 'all';

  return (
    <section aria-labelledby="registry-heading" className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium text-blue-700">
            Public Case Index · January 20, 2025 to December 4, 2026
          </p>
          <h2 id="registry-heading" className="font-display mt-1 text-2xl font-bold tracking-tight text-slate-900">
            Searchable Public Record Registry
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <p className="font-mono-tabular text-xs text-slate-500 sm:text-sm">
            Showing <strong className="text-slate-900">{filteredEntries.length}</strong> of{' '}
            <strong className="text-slate-900">{entries.length}</strong> verified cases
          </p>

          <div className="inline-flex rounded-lg border border-slate-200 bg-white p-1">
            <button
              type="button"
              onClick={() => setViewMode('cards')}
              className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                viewMode === 'cards' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              Card View
            </button>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                viewMode === 'table' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Table2 className="h-3.5 w-3.5" />
              Table View
            </button>
          </div>
        </div>
      </div>

      {/* Category Filter Strip */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
        <p className="mb-3 text-xs font-semibold text-slate-500">Filter by Classification</p>
        <div className="grid grid-cols-1 gap-x-6 gap-y-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5">
          <button
            type="button"
            onClick={() => setSelectedCategory('all')}
            className={`flex items-baseline justify-between rounded-md px-2.5 py-1.5 text-left text-sm transition-colors ${
              selectedCategory === 'all'
                ? 'bg-blue-50 font-semibold text-blue-700'
                : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
            }`}
          >
            <span>all categories</span>
            <span className="font-mono-tabular text-xs">{entries.length}</span>
          </button>
          {ALL_CATEGORIES.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(active ? 'all' : cat)}
                className={`flex items-baseline justify-between rounded-md px-2.5 py-1.5 text-left text-sm transition-colors ${
                  active
                    ? 'bg-blue-50 font-semibold text-blue-700'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <span className="truncate pr-2">{cat}</span>
                <span className="font-mono-tabular text-xs">{categoryCounts.get(cat) ?? 0}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Search and Filter Toolbar */}
      <div className="grid gap-4 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-2 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <label htmlFor="registry-search" className="block text-xs font-semibold text-slate-600">
            Search Name, Agency, Outlet, or Keyword (Press Slash Key)
          </label>
          <div className="relative mt-1.5">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              ref={searchInputRef}
              id="registry-search"
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search person, organization, ProPublica, contract..."
              className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        <div className="lg:col-span-3">
          <label htmlFor="status-filter" className="block text-xs font-semibold text-slate-600">
            Verification Status
          </label>
          <select
            id="status-filter"
            value={selectedStatus}
            onChange={(e) => handleStatusChange(e.target.value as EntryStatus | 'all')}
            className="mt-1.5 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none"
          >
            <option value="all">All Status Labels</option>
            {ALL_STATUSES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        </div>

        <div className="lg:col-span-2">
          <label htmlFor="year-filter" className="block text-xs font-semibold text-slate-600">
            Calendar Year
          </label>
          <select
            id="year-filter"
            value={selectedYear}
            onChange={(e) => setSelectedYear(e.target.value as 'all' | '2025' | '2026')}
            className="mt-1.5 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none"
          >
            <option value="all">All Years (2025 to 2026)</option>
            <option value="2025">2025</option>
            <option value="2026">2026</option>
          </select>
        </div>

        <div className="lg:col-span-2">
          <label htmlFor="sort-select" className="block text-xs font-semibold text-slate-600">
            Sort Order
          </label>
          <div className="relative mt-1.5">
            <ArrowUpDown className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <select
              id="sort-select"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pr-2 pl-8 text-sm text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none"
            >
              <option value="date-desc">Newest Date First</option>
              <option value="date-asc">Oldest Date First</option>
              <option value="amount-desc">Highest Dollar Figure</option>
            </select>
          </div>
        </div>

        {hasActiveFilters && (
          <div className="flex items-center justify-between border-t border-slate-200 pt-3 sm:col-span-2 lg:col-span-12">
            <p className="text-xs text-slate-500">
              Active filter applied — {filteredEntries.length} matching records found.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 hover:underline"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset All Filters
            </button>
          </div>
        )}
      </div>

      {/* Results Area */}
      {filteredEntries.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-12 text-center">
          <p className="font-display text-lg font-semibold text-slate-900">No matching records found</p>
          <p className="mt-1.5 text-sm text-slate-500">
            Try broadening your search terms or clearing the status, category, or year filters.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-4 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
          >
            Clear Filters
          </button>
        </div>
      ) : viewMode === 'cards' ? (
        <div className="grid gap-4">
          {visibleEntries.map((entry, idx) => {
            const markerColor = getStatusMarkerColor(entry.status);
            return (
              <motion.article
                key={entry.id}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.16, delay: Math.min(idx * 0.012, 0.18) }}
                className="group rounded-xl border border-slate-200 bg-white p-5 transition-colors hover:border-blue-300 sm:p-6"
              >
                {/* Inline Unboxed Metadata Row */}
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                    <span className="font-mono-tabular font-semibold text-slate-900">{entry.id}</span>
                    <span className="text-slate-300" aria-hidden="true">
                      ·
                    </span>
                    <time dateTime={entry.date} className="font-mono-tabular text-slate-500">
                      {formatFullDate(entry.date)}
                    </time>
                    <span className="text-slate-300" aria-hidden="true">
                      ·
                    </span>
                    <span className="font-medium text-slate-600">{entry.category}</span>
                    <span className="text-slate-300" aria-hidden="true">
                      ·
                    </span>
                    <span className={`inline-flex items-center gap-1.5 font-semibold ${getStatusAccentClass(entry.status)}`}>
                      <span
                        className="inline-block h-2 w-2 shrink-0 rounded-xs"
                        style={{ backgroundColor: markerColor }}
                        aria-hidden="true"
                      />
                      {entry.status}
                    </span>
                  </div>

                  {entry.amount_usd !== null && (
                    <div className="font-mono-tabular text-sm font-bold text-blue-700">
                      {formatCurrency(entry.amount_usd)}
                    </div>
                  )}
                </div>

                {/* Headline & Summary */}
                <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0 flex-1">
                    <h3 className="font-display text-lg font-bold leading-snug text-slate-900 sm:text-xl">
                      <button
                        type="button"
                        onClick={() => onInspectEntry(entry)}
                        className="text-left transition-colors group-hover:text-blue-700 focus:outline-none"
                      >
                        {entry.title}
                      </button>
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-slate-600 sm:text-[15px]">
                      {entry.summary}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => onInspectEntry(entry)}
                    className="inline-flex shrink-0 items-center gap-1.5 self-start whitespace-nowrap rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:border-blue-600 hover:bg-blue-700 hover:text-white"
                  >
                    Inspect Full Dossier
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </button>
                </div>

                {/* Status Basis */}
                <div className="mt-3 border-t border-slate-100 pt-2.5 text-xs leading-relaxed text-slate-500">
                  <span className="font-semibold text-slate-700">Status Basis: </span>
                  {entry.status_basis}
                </div>

                {/* Footer Links */}
                <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span className="font-semibold text-slate-700">Named Figures:</span>
                    {entry.persons.map((p, pIdx) => (
                      <React.Fragment key={`${entry.id}-${p.name}`}>
                        <button
                          type="button"
                          onClick={() => onSelectPerson(p.name)}
                          className="font-medium text-slate-800 underline decoration-slate-300 underline-offset-2 hover:text-blue-700 hover:decoration-blue-600"
                        >
                          {p.name}
                        </button>
                        {pIdx < entry.persons.length - 1 && <span className="text-slate-400">,</span>}
                      </React.Fragment>
                    ))}
                    <span className="text-slate-300" aria-hidden="true">
                      ·
                    </span>
                    <button
                      type="button"
                      onClick={() => onSelectOrganization(entry.organizations[0])}
                      className="font-medium text-blue-700 underline decoration-blue-200 underline-offset-2 hover:text-blue-900"
                    >
                      {entry.organizations[0]}
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    {entry.sources.map((src, sIdx) => (
                      <a
                        key={`${entry.id}-src-${sIdx}`}
                        href={src.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-medium text-blue-700 underline decoration-blue-200 underline-offset-2 hover:text-blue-900"
                      >
                        {src.name}
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    ))}
                  </div>
                </div>
              </motion.article>
            );
          })}
        </div>
      ) : (
        /* Analytical Data Table View */
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <th className="px-4 py-3">Case Identifier</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Case Headline</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Sourced Figure</th>
                <th className="px-4 py-3">Dossier</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {visibleEntries.map((entry) => (
                <tr key={`tbl-${entry.id}`} className="transition-colors hover:bg-slate-50">
                  <td className="font-mono-tabular whitespace-nowrap px-4 py-3 text-xs font-semibold text-slate-900">
                    {entry.id}
                  </td>
                  <td className="font-mono-tabular whitespace-nowrap px-4 py-3 text-xs text-slate-500">
                    {formatFullDate(entry.date)}
                  </td>
                  <td className="min-w-[260px] px-4 py-3 font-medium text-slate-900">
                    <button
                      type="button"
                      onClick={() => onInspectEntry(entry)}
                      className="text-left hover:text-blue-700 hover:underline"
                    >
                      {entry.title}
                    </button>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-xs text-slate-600">{entry.category}</td>
                  <td className={`whitespace-nowrap px-4 py-3 text-xs font-semibold ${getStatusAccentClass(entry.status)}`}>
                    {entry.status}
                  </td>
                  <td className="font-mono-tabular whitespace-nowrap px-4 py-3 text-right text-xs font-semibold text-blue-700">
                    {entry.amount_usd !== null ? formatCurrency(entry.amount_usd) : 'Not applicable'}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3">
                    <button
                      type="button"
                      onClick={() => onInspectEntry(entry)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:text-blue-900"
                    >
                      Open
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Pagination Button */}
      {filteredEntries.length > 24 && (
        <div className="flex items-center justify-center pt-2">
          <button
            type="button"
            onClick={() => setShowAllRows((prev) => !prev)}
            className="rounded-lg border border-slate-300 bg-white px-6 py-2.5 text-sm font-semibold text-slate-800 transition-colors hover:border-blue-600 hover:bg-blue-700 hover:text-white"
          >
            {showAllRows
              ? 'Show First Twenty-Four Records'
              : `Display All ${filteredEntries.length} Matching Records`}
          </button>
        </div>
      )}
    </section>
  );
};
