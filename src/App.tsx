import React, { useMemo, useState } from 'react';
import {
  Download,
  ExternalLink,
  Menu,
  X,
  Scale,
  Database,
  CalendarRange,
  Landmark,
  Network,
  BookOpen,
  ChevronRight,
} from 'lucide-react';
import entriesRaw from './data/entries.json';
import layer2Raw from './data/layer2.json';
import {
  ALL_STATUSES,
  type EntryStatus,
  type Layer2Dataset,
  type TrackerEntry,
  type ViewTab,
} from './types';
import { getStatusAccentClass, getStatusMarkerColor } from './utils/formatters';
import { RegistryView } from './components/RegistryView';
import { TimelineView } from './components/TimelineView';
import { FollowTheMoneyView } from './components/FollowTheMoneyView';
import { DirectoryView } from './components/DirectoryView';
import { MethodologyView } from './components/MethodologyView';
import { DatasetModal } from './components/DatasetModal';
import { CaseDossierDrawer } from './components/CaseDossierDrawer';

const entries = entriesRaw as TrackerEntry[];
const layer2 = layer2Raw as Layer2Dataset;

const NAV_ITEMS: { id: ViewTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'registry', label: 'Registry', icon: Database },
  { id: 'timeline', label: 'Timeline', icon: CalendarRange },
  { id: 'money', label: 'Follow the Money', icon: Landmark },
  { id: 'directory', label: 'People and Network', icon: Network },
  { id: 'methodology', label: 'How It Is Made', icon: BookOpen },
];

export function App() {
  const [activeView, setActiveView] = useState<ViewTab>('registry');
  const [registryStatusFilter, setRegistryStatusFilter] = useState<EntryStatus | 'all'>('all');
  const [inspectedEntry, setInspectedEntry] = useState<TrackerEntry | null>(null);
  const [isDownloadOpen, setIsDownloadOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [pendingActor, setPendingActor] = useState<{
    name: string;
    kind: 'person' | 'organization';
  } | null>(null);

  const stats = useMemo(() => {
    const persons = new Set<string>();
    const orgs = new Set<string>();
    let monetaryCount = 0;
    const statusCounts: Record<EntryStatus, number> = {
      allegation: 0,
      'documented fact': 0,
      'ongoing investigation': 0,
      'official finding': 0,
      'court ruling': 0,
    };

    for (const e of entries) {
      for (const p of e.persons) persons.add(p.name);
      for (const o of e.organizations) orgs.add(o);
      if (e.amount_usd !== null) monetaryCount += 1;
      statusCounts[e.status] += 1;
    }

    return {
      totalCases: entries.length,
      totalActors: persons.size + orgs.size,
      monetaryCount,
      statusCounts,
    };
  }, []);

  const currentNavLabel = NAV_ITEMS.find((item) => item.id === activeView)?.label ?? 'Registry';

  const navigateToActor = (name: string, kind: 'person' | 'organization') => {
    setInspectedEntry(null);
    setPendingActor({ name, kind });
    setActiveView('directory');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleNavClick = (tab: ViewTab) => {
    setActiveView(tab);
    setIsMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const jumpToStatusFilter = (status: EntryStatus) => {
    setRegistryStatusFilter(status);
    setActiveView('registry');
    window.scrollTo({ top: 180, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Desktop Workspace Sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-40 lg:flex lg:w-64 lg:flex-col lg:border-r lg:border-slate-200 lg:bg-white">
        {/* Brand Wordmark */}
        <div className="flex h-16 shrink-0 items-center gap-3 border-b border-slate-200 px-5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-900 text-white">
            <Scale className="h-4 w-4" />
          </div>
          <button
            type="button"
            onClick={() => handleNavClick('registry')}
            className="font-display truncate text-left text-sm font-bold tracking-tight text-slate-900"
          >
            Corruption Tracker
          </button>
        </div>

        {/* Navigation Links */}
        <nav aria-label="Primary workspace sections" className="flex-1 space-y-1 px-3 py-5">
          <p className="px-3 pb-2 text-xs font-medium text-slate-400">Workspace Views</p>
          {NAV_ITEMS.map((item) => {
            const active = activeView === item.id;
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                className={`flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                  active
                    ? 'bg-blue-50 font-semibold text-blue-700'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <span className="flex items-center gap-2.5 whitespace-nowrap">
                  <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-blue-700' : 'text-slate-400'}`} />
                  {item.label}
                </span>
                {item.id === 'registry' && (
                  <span className="font-mono-tabular text-xs text-slate-400">{stats.totalCases}</span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Bottom Sidebar Attribution */}
        <div className="border-t border-slate-200 p-4 text-xs text-slate-500">
          <p className="font-medium text-slate-800">Coverage Window</p>
          <p className="mt-0.5 text-slate-500">January 20, 2025 to December 4, 2026</p>
          <a
            href="https://poidh.xyz/base/bounty/1577"
            target="_blank"
            rel="noopener noreferrer"
            className="mt-3 inline-flex items-center gap-1.5 font-semibold text-blue-700 hover:text-blue-800 hover:underline"
          >
            Built for poidh Bounty 1577
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
      </aside>

      {/* Main Content Shell */}
      <div className="flex min-h-screen flex-col lg:pl-64">
        {/* Sticky Top Workspace Header (3-zone compact bar) */}
        <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur-md">
          <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-4 px-4 sm:h-16 sm:px-6 lg:px-8">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                onClick={() => setIsMobileMenuOpen((prev) => !prev)}
                aria-label={isMobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
                aria-expanded={isMobileMenuOpen}
                className="rounded-lg border border-slate-200 bg-white p-2.5 text-slate-700 hover:bg-slate-50 lg:hidden"
              >
                {isMobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
              </button>

              <div className="flex min-w-0 items-center gap-2 text-sm">
                <span className="font-display hidden truncate font-semibold text-slate-500 sm:inline">
                  American Political Corruption Tracker
                </span>
                <ChevronRight className="hidden h-4 w-4 shrink-0 text-slate-300 sm:inline" />
                <span className="font-display truncate font-bold text-slate-900">{currentNavLabel}</span>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-3">
              <button
                type="button"
                onClick={() => setIsDownloadOpen(true)}
                className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-800 sm:text-sm"
              >
                <Download className="h-4 w-4" />
                <span>Download Dataset</span>
              </button>
            </div>
          </div>

          {/* Mobile Navigation Drawer */}
          {isMobileMenuOpen && (
            <div className="border-t border-slate-200 bg-white px-4 py-3 lg:hidden">
              <nav aria-label="Mobile sections" className="flex flex-col space-y-1">
                {NAV_ITEMS.map((item) => {
                  const active = activeView === item.id;
                  const Icon = item.icon;
                  return (
                    <button
                      key={`mob-${item.id}`}
                      type="button"
                      onClick={() => handleNavClick(item.id)}
                      className={`flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-sm font-medium ${
                        active ? 'bg-blue-50 font-semibold text-blue-700' : 'text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                      {item.label}
                    </button>
                  );
                })}
              </nav>
            </div>
          )}
        </header>

        {/* Main Workspace Container */}
        <main className="mx-auto w-full max-w-7xl flex-1 space-y-6 px-4 py-6 sm:px-6 lg:px-8">
          {/* Modern Overview Header + KPI Strip */}
          <section aria-label="Database overview" className="space-y-4">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
              <div className="max-w-3xl space-y-1.5">
                <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                  American Political Corruption Tracker
                </h1>
                <p className="text-sm leading-relaxed text-slate-600 sm:text-base">
                  Open-source public accountability database tracking alleged corruption, conflicts of interest, and
                  abuses of power involving Donald Trump, his administration, and Republican Party officials from January
                  20, 2025 to the present.
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-3 text-xs">
                <a
                  href="https://poidh.xyz/base/bounty/1577"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 font-semibold text-slate-700 transition-colors hover:border-blue-600 hover:text-blue-700"
                >
                  poidh Bounty 1577
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            </div>

            {/* 4-Column Metric Strip */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-xl border border-slate-200 bg-white p-4">
                <p className="text-xs font-medium text-slate-500">Verified Cases</p>
                <p className="font-mono-tabular mt-1 text-2xl font-bold text-slate-900">{stats.totalCases}</p>
                <p className="mt-1 text-xs text-slate-500">Cross-checked against live citations</p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-4">
                <p className="text-xs font-medium text-slate-500">Indexed Profiles</p>
                <p className="font-mono-tabular mt-1 text-2xl font-bold text-slate-900">{stats.totalActors}</p>
                <p className="mt-1 text-xs text-slate-500">Officials, entities, and agencies</p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-4">
                <p className="text-xs font-medium text-slate-500">Sourced Financial Records</p>
                <p className="font-mono-tabular mt-1 text-2xl font-bold text-blue-700">{stats.monetaryCount}</p>
                <p className="mt-1 text-xs text-slate-500">Paired with dollar basis citations</p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-4">
                <p className="text-xs font-medium text-slate-500">Reference Source Directory</p>
                <p className="font-mono-tabular mt-1 text-2xl font-bold text-slate-900">45</p>
                <p className="mt-1 text-xs text-slate-500">Watchdog outlets and federal portals</p>
              </div>
            </div>

            {/* Interactive Verification Status Breakdown + Presumption of Innocence */}
            <div className="grid gap-4 lg:grid-cols-12">
              <div className="rounded-xl border border-slate-200 bg-white p-4 lg:col-span-7">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-slate-800">Verification Status Breakdown</span>
                  <span className="text-slate-500">Select any status to filter the Registry</span>
                </div>
                <div className="mt-2.5 flex h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                  {ALL_STATUSES.map((status) => {
                    const count = stats.statusCounts[status];
                    const widthPercent = (count / Math.max(1, stats.totalCases)) * 100;
                    return (
                      <button
                        key={`hero-bar-${status}`}
                        type="button"
                        onClick={() => jumpToStatusFilter(status)}
                        style={{
                          width: `${widthPercent}%`,
                          backgroundColor: getStatusMarkerColor(status),
                        }}
                        title={`${status}: ${count} entries`}
                        aria-label={`Filter registry by ${status} (${count} entries)`}
                        className="h-full transition-opacity hover:opacity-80"
                      />
                    );
                  })}
                </div>
                <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-xs">
                  {ALL_STATUSES.map((status) => (
                    <button
                      key={`hero-row-${status}`}
                      type="button"
                      onClick={() => jumpToStatusFilter(status)}
                      className="inline-flex items-center gap-1.5 text-left transition-opacity hover:opacity-75"
                    >
                      <span
                        className="inline-block h-2 w-2 rounded-xs"
                        style={{ backgroundColor: getStatusMarkerColor(status) }}
                      />
                      <span className={`font-medium capitalize ${getStatusAccentClass(status)}`}>{status}</span>
                      <span className="font-mono-tabular font-semibold text-slate-700">
                        {stats.statusCounts[status]}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              <div
                role="note"
                aria-label="Integrity and Presumption of Innocence Notice"
                className="flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-4 text-xs leading-relaxed text-slate-600 lg:col-span-5"
              >
                <Scale className="mt-0.5 h-4 w-4 shrink-0 text-blue-700" />
                <p>
                  <strong className="font-semibold text-slate-900">Presumption of Innocence Notice: </strong>
                  Inclusion in this tracker is not a finding of wrongdoing; individuals named are presumed innocent
                  until a court rules otherwise. Contested claims are labeled{' '}
                  <span className="font-mono-tabular font-semibold text-red-700">allegation</span> alongside their
                  primary supporting citation.
                </p>
              </div>
            </div>
          </section>

          {/* Active Data View */}
          {activeView === 'registry' && (
            <RegistryView
              entries={entries}
              externalStatusFilter={registryStatusFilter}
              onStatusFilterChange={setRegistryStatusFilter}
              onInspectEntry={setInspectedEntry}
              onSelectPerson={(name) => navigateToActor(name, 'person')}
              onSelectOrganization={(name) => navigateToActor(name, 'organization')}
            />
          )}

          {activeView === 'timeline' && (
            <TimelineView
              entries={entries}
              onInspectEntry={setInspectedEntry}
              onSelectPerson={(name) => navigateToActor(name, 'person')}
            />
          )}

          {activeView === 'money' && (
            <FollowTheMoneyView
              entries={entries}
              layer2={layer2}
              onInspectEntry={setInspectedEntry}
              onSelectPerson={(name) => navigateToActor(name, 'person')}
              onSelectOrganization={(name) => navigateToActor(name, 'organization')}
            />
          )}

          {activeView === 'directory' && (
            <DirectoryView
              entries={entries}
              initialSelectedActor={pendingActor}
              onClearInitialActor={() => setPendingActor(null)}
              onInspectEntry={setInspectedEntry}
            />
          )}

          {activeView === 'methodology' && <MethodologyView />}
        </main>

        {/* Clean Institutional Footer */}
        <footer className="mt-12 border-t border-slate-200 bg-white">
          <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-6 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
            <div className="space-y-1 text-xs text-slate-500">
              <p className="font-semibold text-slate-800">
                American Political Corruption Tracker · Massachusetts Institute of Technology License
              </p>
              <p>
                Open-source static civic database with zero server dependencies. Permanent reference:{' '}
                <a
                  href="https://poidh.xyz/base/bounty/1577"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-medium text-blue-700 underline underline-offset-2"
                >
                  https://poidh.xyz/base/bounty/1577
                </a>
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-4 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setIsDownloadOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2 text-slate-800 transition-colors hover:border-blue-600 hover:text-blue-700"
              >
                <Download className="h-3.5 w-3.5" />
                Download JavaScript Object Notation or Comma-Separated Values
              </button>
              <button
                type="button"
                onClick={() => handleNavClick('methodology')}
                className="text-blue-700 hover:underline"
              >
                Methodology and Sources
              </button>
            </div>
          </div>
        </footer>
      </div>

      <CaseDossierDrawer
        entry={inspectedEntry}
        onClose={() => setInspectedEntry(null)}
        onSelectPerson={(name) => navigateToActor(name, 'person')}
        onSelectOrganization={(name) => navigateToActor(name, 'organization')}
      />

      <DatasetModal
        isOpen={isDownloadOpen}
        onClose={() => setIsDownloadOpen(false)}
        entries={entries}
      />
    </div>
  );
}

export default App;
