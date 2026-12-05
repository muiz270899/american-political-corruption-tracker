import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { Search, Users, Network, ExternalLink, ArrowUpRight } from 'lucide-react';
import type { EntryStatus, TrackerEntry } from '../types';
import { ALL_STATUSES } from '../types';
import {
  formatCurrency,
  formatFullDate,
  getStatusAccentClass,
  getStatusMarkerColor,
} from '../utils/formatters';

interface DirectoryViewProps {
  entries: TrackerEntry[];
  initialSelectedActor: { name: string; kind: 'person' | 'organization' } | null;
  onClearInitialActor: () => void;
  onInspectEntry: (entry: TrackerEntry) => void;
}

interface ActorProfile {
  name: string;
  kind: 'person' | 'organization';
  roles: string[];
  cases: TrackerEntry[];
  connectedPersons: { name: string; count: number }[];
  connectedOrganizations: { name: string; count: number }[];
}

export const DirectoryView: React.FC<DirectoryViewProps> = ({
  entries,
  initialSelectedActor,
  onClearInitialActor,
  onInspectEntry,
}) => {
  const [subView, setSubView] = useState<'index' | 'map'>('index');
  const [directoryFilter, setDirectoryFilter] = useState<'all' | 'person' | 'organization'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedActorKey, setSelectedActorKey] = useState<string>(() =>
    initialSelectedActor ? `${initialSelectedActor.kind}:${initialSelectedActor.name}` : 'person:Donald Trump'
  );

  // Sync when navigated from another view
  React.useEffect(() => {
    if (initialSelectedActor) {
      setSelectedActorKey(`${initialSelectedActor.kind}:${initialSelectedActor.name}`);
      setSubView('index');
      onClearInitialActor();
    }
  }, [initialSelectedActor, onClearInitialActor]);

  // Build complete People and Organizations profiles from dataset
  const { profilesMap, sortedProfiles, maxCaseCount } = useMemo(() => {
    const map = new Map<string, ActorProfile>();

    const getOrCreate = (name: string, kind: 'person' | 'organization'): ActorProfile => {
      const key = `${kind}:${name}`;
      let prof = map.get(key);
      if (!prof) {
        prof = {
          name,
          kind,
          roles: [],
          cases: [],
          connectedPersons: [],
          connectedOrganizations: [],
        };
        map.set(key, prof);
      }
      return prof;
    };

    const coPersons = new Map<string, Map<string, number>>();
    const coOrgs = new Map<string, Map<string, number>>();

    for (const entry of entries) {
      for (const p of entry.persons) {
        const key = `person:${p.name}`;
        const prof = getOrCreate(p.name, 'person');
        if (!prof.roles.includes(p.role)) prof.roles.push(p.role);
        prof.cases.push(entry);

        const pm = coPersons.get(key) || new Map<string, number>();
        for (const p2 of entry.persons) {
          if (p2.name !== p.name) pm.set(p2.name, (pm.get(p2.name) || 0) + 1);
        }
        coPersons.set(key, pm);

        const om = coOrgs.get(key) || new Map<string, number>();
        for (const o of entry.organizations) {
          om.set(o, (om.get(o) || 0) + 1);
        }
        coOrgs.set(key, om);
      }

      for (const org of entry.organizations) {
        const key = `organization:${org}`;
        const prof = getOrCreate(org, 'organization');
        prof.cases.push(entry);

        const pm = coPersons.get(key) || new Map<string, number>();
        for (const p of entry.persons) {
          pm.set(p.name, (pm.get(p.name) || 0) + 1);
        }
        coPersons.set(key, pm);

        const om = coOrgs.get(key) || new Map<string, number>();
        for (const o2 of entry.organizations) {
          if (o2 !== org) om.set(o2, (om.get(o2) || 0) + 1);
        }
        coOrgs.set(key, om);
      }
    }

    for (const [key, prof] of map.entries()) {
      prof.cases.sort((a, b) => b.date.localeCompare(a.date));
      prof.connectedPersons = Array.from((coPersons.get(key) || new Map()).entries())
        .map(([name, count]) => ({ name, count }))
        .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
      prof.connectedOrganizations = Array.from((coOrgs.get(key) || new Map()).entries())
        .map(([name, count]) => ({ name, count }))
        .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
    }

    const list = Array.from(map.values()).sort(
      (a, b) => b.cases.length - a.cases.length || a.name.localeCompare(b.name)
    );
    const maxCount = list.length > 0 ? list[0].cases.length : 1;
    return { profilesMap: map, sortedProfiles: list, maxCaseCount: maxCount };
  }, [entries]);

  const filteredDirectory = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return sortedProfiles.filter((prof) => {
      if (directoryFilter !== 'all' && prof.kind !== directoryFilter) return false;
      if (!q) return true;
      return (
        prof.name.toLowerCase().includes(q) ||
        prof.roles.some((r) => r.toLowerCase().includes(q))
      );
    });
  }, [sortedProfiles, directoryFilter, searchQuery]);

  const activeProfile =
    profilesMap.get(selectedActorKey) || sortedProfiles[0] || null;

  const activeStatusCounts = useMemo(() => {
    const counts: Record<EntryStatus, number> = {
      allegation: 0,
      'documented fact': 0,
      'ongoing investigation': 0,
      'official finding': 0,
      'court ruling': 0,
    };
    if (activeProfile) {
      for (const c of activeProfile.cases) {
        counts[c.status] += 1;
      }
    }
    return counts;
  }, [activeProfile]);

  // Relationship Map State
  const [mapFocusPerson, setMapFocusPerson] = useState<string>('ALL_TOP');
  const [minEdgeWeight, setMinEdgeWeight] = useState<number>(1);
  const [selectedEdgeKey, setSelectedEdgeKey] = useState<string | null>(null);
  const [hoveredNodeKey, setHoveredNodeKey] = useState<string | null>(null);

  const networkData = useMemo(() => {
    const edgeCases = new Map<string, TrackerEntry[]>();
    const personTotals = new Map<string, number>();

    for (const e of entries) {
      for (const p of e.persons) {
        personTotals.set(p.name, (personTotals.get(p.name) || 0) + 1);
      }
      for (const p of e.persons) {
        for (const o of e.organizations) {
          const key = `${p.name}|||${o}`;
          const arr = edgeCases.get(key) || [];
          arr.push(e);
          edgeCases.set(key, arr);
        }
      }
    }

    let candidatePersons: string[];
    if (mapFocusPerson === 'ALL_TOP') {
      candidatePersons = Array.from(personTotals.entries())
        .sort((a, b) => b[1] - a[1])
        .slice(0, 9)
        .map(([n]) => n);
    } else {
      candidatePersons = [mapFocusPerson];
    }

    const activeEdges: { person: string; org: string; cases: TrackerEntry[]; key: string }[] = [];
    const orgScore = new Map<string, number>();

    for (const [key, list] of edgeCases.entries()) {
      const [p, o] = key.split('|||');
      if (!candidatePersons.includes(p)) continue;
      if (list.length < minEdgeWeight) continue;
      activeEdges.push({ person: p, org: o, cases: list, key });
      orgScore.set(o, (orgScore.get(o) || 0) + list.length);
    }

    const topOrgs = Array.from(orgScore.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 14)
      .map(([o]) => o);

    const visibleEdges = activeEdges.filter((edge) => topOrgs.includes(edge.org));
    const visiblePersons = candidatePersons.filter((p) =>
      visibleEdges.some((edge) => edge.person === p)
    );

    return {
      persons: visiblePersons,
      orgs: topOrgs,
      edges: visibleEdges,
      allPersonsList: Array.from(personTotals.entries())
        .filter(([, count]) => count >= 2)
        .sort((a, b) => b[1] - a[1])
        .map(([name, count]) => ({ name, count })),
    };
  }, [entries, mapFocusPerson, minEdgeWeight]);

  const activeEdge = useMemo(() => {
    if (!networkData.edges.length) return null;
    return networkData.edges.find((e) => e.key === selectedEdgeKey) || networkData.edges[0];
  }, [networkData, selectedEdgeKey]);

  return (
    <section aria-labelledby="directory-heading" className="space-y-6">
      <div className="border-b border-slate-200 pb-4">
        <p className="text-xs font-medium text-blue-700">
          Actor Index and Structural Connections · {sortedProfiles.length} Indexed Profiles
        </p>
        <div className="mt-1.5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <h2 id="directory-heading" className="font-display text-2xl font-bold tracking-tight text-slate-900">
            People, Organizations, and Relationship Map
          </h2>
          <div className="inline-flex overflow-hidden rounded-lg border border-slate-200 bg-white p-1">
            <button
              type="button"
              onClick={() => setSubView('index')}
              className={`inline-flex items-center gap-2 whitespace-nowrap rounded-md px-4 py-1.5 text-sm font-semibold transition-colors ${
                subView === 'index'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Users className="h-4 w-4" />
              Directory Profiles
            </button>
            <button
              type="button"
              onClick={() => setSubView('map')}
              className={`inline-flex items-center gap-2 whitespace-nowrap rounded-md px-4 py-1.5 text-sm font-semibold transition-colors ${
                subView === 'map'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Network className="h-4 w-4" />
              Relationship Map
            </button>
          </div>
        </div>
      </div>

      {subView === 'index' ? (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Left Directory Column */}
          <div className="space-y-4 lg:col-span-5">
            <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-4">
              <div>
                <label htmlFor="directory-search" className="block text-xs font-semibold text-slate-600">
                  Find Person or Organization
                </label>
                <div className="relative mt-1.5">
                  <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="directory-search"
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Filter directory by name or title..."
                    className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-2 text-xs font-semibold">
                {(['all', 'person', 'organization'] as const).map((kind) => (
                  <button
                    key={kind}
                    type="button"
                    onClick={() => setDirectoryFilter(kind)}
                    className={`rounded-lg border px-3 py-1.5 transition-colors ${
                      directoryFilter === kind
                        ? 'border-slate-900 bg-slate-900 text-white'
                        : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-white hover:text-slate-900'
                    }`}
                  >
                    {kind === 'all'
                      ? 'All Profiles'
                      : kind === 'person'
                      ? 'Individuals'
                      : 'Organizations'}
                  </button>
                ))}
              </div>
            </div>

            <div className="max-h-[680px] divide-y divide-slate-200 overflow-y-auto rounded-xl border border-slate-200 bg-white">
              {filteredDirectory.map((prof) => {
                const key = `${prof.kind}:${prof.name}`;
                const isSelected = activeProfile && `${activeProfile.kind}:${activeProfile.name}` === key;
                const widthPercent = Math.max(4, Math.round((prof.cases.length / maxCaseCount) * 100));
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setSelectedActorKey(key)}
                    className={`group relative flex w-full flex-col gap-1.5 px-4 py-3 text-left transition-colors ${
                      isSelected ? 'bg-blue-50/70' : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex w-full items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className={`truncate text-sm font-semibold ${isSelected ? 'text-blue-700' : 'text-slate-900'}`}>
                          {prof.name}
                        </p>
                        <p className="truncate text-xs text-slate-500">
                          {prof.kind === 'person' ? prof.roles[0] : 'Organization or Government Body'}
                        </p>
                      </div>
                      <span className="font-mono-tabular shrink-0 text-xs font-semibold text-slate-500">
                        {prof.cases.length} {prof.cases.length === 1 ? 'case' : 'cases'}
                      </span>
                    </div>
                    <div className="h-1 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className={`h-full rounded-full transition-all ${isSelected ? 'bg-blue-700' : 'bg-slate-300 group-hover:bg-slate-400'}`}
                        style={{ width: `${widthPercent}%` }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right Profile Inspector */}
          <div className="lg:col-span-7">
            {activeProfile && (
              <motion.div
                key={`${activeProfile.kind}:${activeProfile.name}`}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.18 }}
                className="rounded-xl border border-slate-200 bg-white p-6"
              >
                <div className="border-b border-slate-200 pb-5">
                  <p className="text-xs font-semibold text-blue-700">
                    {activeProfile.kind === 'person' ? 'Individual Profile' : 'Organization and Agency Profile'}
                  </p>
                  <h3 className="font-display mt-1 text-2xl font-bold text-slate-900">
                    {activeProfile.name}
                  </h3>
                  {activeProfile.roles.length > 0 && (
                    <p className="mt-1.5 text-sm text-slate-600">
                      Documented Roles: {activeProfile.roles.join(' · ')}
                    </p>
                  )}

                  {/* Status Composition Bar */}
                  <div className="mt-4 space-y-2">
                    <div className="flex h-2 w-full overflow-hidden rounded-full bg-slate-100">
                      {ALL_STATUSES.map((st) => {
                        const cnt = activeStatusCounts[st];
                        if (!cnt) return null;
                        return (
                          <div
                            key={`prof-bar-${st}`}
                            style={{
                              width: `${(cnt / activeProfile.cases.length) * 100}%`,
                              backgroundColor: getStatusMarkerColor(st),
                            }}
                            title={`${st}: ${cnt}`}
                          />
                        );
                      })}
                    </div>
                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
                      {ALL_STATUSES.map((st) => {
                        const cnt = activeStatusCounts[st];
                        if (!cnt) return null;
                        return (
                          <span key={`prof-legend-${st}`} className="inline-flex items-center gap-1.5">
                            <span
                              className="inline-block h-2 w-2 rounded-xs"
                              style={{ backgroundColor: getStatusMarkerColor(st) }}
                            />
                            <span className="capitalize">{st}:</span>
                            <span className="font-mono-tabular font-semibold text-slate-900">{cnt}</span>
                          </span>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Connected Entities */}
                <div className="grid gap-4 border-b border-slate-200 py-4 sm:grid-cols-2">
                  <div>
                    <p className="text-xs font-semibold text-slate-500">
                      Connected Individuals ({activeProfile.connectedPersons.length})
                    </p>
                    <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1.5 text-xs">
                      {activeProfile.connectedPersons.slice(0, 12).map((cp) => (
                        <button
                          key={`cp-${cp.name}`}
                          type="button"
                          onClick={() => setSelectedActorKey(`person:${cp.name}`)}
                          className="font-medium text-slate-900 underline decoration-slate-300 underline-offset-2 hover:text-blue-700"
                        >
                          {cp.name} ({cp.count})
                        </button>
                      ))}
                      {activeProfile.connectedPersons.length === 0 && (
                        <span className="text-slate-500">No co-named individuals in current records</span>
                      )}
                    </div>
                  </div>

                  <div>
                    <p className="text-xs font-semibold text-slate-500">
                      Connected Organizations ({activeProfile.connectedOrganizations.length})
                    </p>
                    <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1.5 text-xs">
                      {activeProfile.connectedOrganizations.slice(0, 12).map((co) => (
                        <button
                          key={`co-${co.name}`}
                          type="button"
                          onClick={() => setSelectedActorKey(`organization:${co.name}`)}
                          className="font-medium text-blue-700 underline decoration-blue-200 underline-offset-2 hover:text-blue-900"
                        >
                          {co.name} ({co.count})
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Linked Cases */}
                <div className="mt-5 space-y-4">
                  <h4 className="font-display text-lg font-bold text-slate-900">
                    Associated Public Records ({activeProfile.cases.length})
                  </h4>

                  <div className="divide-y divide-slate-200 border-t border-slate-200">
                    {activeProfile.cases.map((entry) => (
                      <div key={`prof-case-${entry.id}`} className="py-4">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                          <div className="flex flex-wrap items-center gap-x-2">
                            <span className="font-mono-tabular font-semibold text-slate-900">{entry.id}</span>
                            <span className="text-slate-300">·</span>
                            <span className="font-mono-tabular text-slate-500">{formatFullDate(entry.date)}</span>
                            <span className="text-slate-300">·</span>
                            <span className="text-slate-600">{entry.category}</span>
                            <span className="text-slate-300">·</span>
                            <span className={`font-semibold ${getStatusAccentClass(entry.status)}`}>
                              {entry.status}
                            </span>
                          </div>
                          {entry.amount_usd !== null && (
                            <span className="font-mono-tabular font-semibold text-blue-700">
                              {formatCurrency(entry.amount_usd)}
                            </span>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => onInspectEntry(entry)}
                          className="font-display mt-1.5 text-left text-base font-bold text-slate-900 hover:text-blue-700"
                        >
                          {entry.title}
                        </button>
                        <p className="mt-1 text-sm leading-relaxed text-slate-600">
                          {entry.summary}
                        </p>
                        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-xs">
                          <div className="flex flex-wrap gap-3">
                            {entry.sources.map((src, sIdx) => (
                              <a
                                key={`pcs-${entry.id}-${sIdx}`}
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
                          <button
                            type="button"
                            onClick={() => onInspectEntry(entry)}
                            className="inline-flex items-center gap-1 font-semibold text-blue-700 underline decoration-blue-200 underline-offset-2 hover:text-blue-900"
                          >
                            Inspect Full Dossier
                            <ArrowUpRight className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </motion.div>
            )}
          </div>
        </div>
      ) : (
        /* Interactive Bipartite Relationship Map */
        <div className="space-y-6">
          <div className="grid gap-4 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-2">
            <div>
              <label htmlFor="map-focus-select" className="block text-xs font-semibold text-slate-600">
                Focus Figure or Core Network
              </label>
              <select
                id="map-focus-select"
                value={mapFocusPerson}
                onChange={(e) => {
                  setMapFocusPerson(e.target.value);
                  setSelectedEdgeKey(null);
                  setHoveredNodeKey(null);
                }}
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none"
              >
                <option value="ALL_TOP">Top Nine Most Connected Figures</option>
                {networkData.allPersonsList.map((p) => (
                  <option key={p.name} value={p.name}>
                    {p.name} ({p.count} documented entries)
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="map-weight-select" className="block text-xs font-semibold text-slate-600">
                Minimum Shared Records Threshold
              </label>
              <select
                id="map-weight-select"
                value={minEdgeWeight}
                onChange={(e) => {
                  setMinEdgeWeight(Number(e.target.value));
                  setSelectedEdgeKey(null);
                }}
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none"
              >
                <option value={1}>One or More Shared Records</option>
                <option value={2}>Two or More Shared Records</option>
                <option value={3}>Three or More Shared Records</option>
              </select>
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-12">
            {/* Scalable Vector Network Graph */}
            <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white p-5 lg:col-span-8">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3 text-xs text-slate-500">
                <div className="flex flex-wrap items-center gap-4">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="inline-block h-2.5 w-2.5 rounded-full bg-slate-900" />
                    Named Official or Figure
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="inline-block h-2.5 w-2.5 rounded-xs bg-blue-700" />
                    Agency, Company, or Committee
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="inline-block h-0.5 w-4 bg-blue-700" />
                    Selected or Hovered Connection
                  </span>
                </div>
                <span>Hover node to spotlight or click link to inspect</span>
              </div>

              {networkData.edges.length === 0 ? (
                <div className="py-16 text-center text-sm text-slate-500">
                  No connections meet the current threshold. Lower the minimum shared records threshold to one.
                </div>
              ) : (
                <svg
                  viewBox={`0 0 880 ${Math.max(480, Math.max(networkData.persons.length, networkData.orgs.length) * 46 + 40)}`}
                  className="w-full min-w-[660px]"
                  role="img"
                  aria-label="Relationship network connecting individuals to organizations and agencies"
                >
                  {(() => {
                    const height = Math.max(480, Math.max(networkData.persons.length, networkData.orgs.length) * 46 + 40);
                    const pStep = (height - 50) / Math.max(1, networkData.persons.length);
                    const oStep = (height - 50) / Math.max(1, networkData.orgs.length);

                    const pCoords = new Map<string, { x: number; y: number }>();
                    networkData.persons.forEach((p, idx) => {
                      pCoords.set(p, { x: 240, y: 35 + idx * pStep + pStep / 2 });
                    });

                    const oCoords = new Map<string, { x: number; y: number }>();
                    networkData.orgs.forEach((o, idx) => {
                      oCoords.set(o, { x: 560, y: 35 + idx * oStep + oStep / 2 });
                    });

                    const isNodeHovered = hoveredNodeKey !== null;

                    return (
                      <>
                        {/* Connecting Ribbons */}
                        {networkData.edges.map((edge) => {
                          const pPos = pCoords.get(edge.person);
                          const oPos = oCoords.get(edge.org);
                          if (!pPos || !oPos) return null;
                          const isSelected = activeEdge?.key === edge.key;
                          const matchesHover =
                            hoveredNodeKey === `p:${edge.person}` || hoveredNodeKey === `o:${edge.org}`;
                          const highlighted = isSelected || matchesHover;
                          const dimmed = isNodeHovered && !matchesHover;
                          const strokeWidth = Math.min(6, 1.3 + edge.cases.length * 0.85);
                          return (
                            <g
                              key={edge.key}
                              onClick={() => setSelectedEdgeKey(edge.key)}
                              className="cursor-pointer"
                            >
                              <path
                                d={`M ${pPos.x} ${pPos.y} C ${(pPos.x + oPos.x) / 2} ${pPos.y}, ${(pPos.x + oPos.x) / 2} ${oPos.y}, ${oPos.x} ${oPos.y}`}
                                fill="none"
                                stroke={highlighted ? '#1D4ED8' : '#CBD5E1'}
                                strokeWidth={highlighted ? Math.max(3, strokeWidth) : strokeWidth}
                                strokeOpacity={dimmed ? 0.14 : highlighted ? 0.95 : 0.7}
                                className="transition-all duration-200"
                              />
                              <path
                                d={`M ${pPos.x} ${pPos.y} C ${(pPos.x + oPos.x) / 2} ${pPos.y}, ${(pPos.x + oPos.x) / 2} ${oPos.y}, ${oPos.x} ${oPos.y}`}
                                fill="none"
                                stroke="transparent"
                                strokeWidth={14}
                              />
                            </g>
                          );
                        })}

                        {/* Person Nodes */}
                        {networkData.persons.map((p) => {
                          const pos = pCoords.get(p)!;
                          const nodeKey = `p:${p}`;
                          const isConnectedToHover =
                            hoveredNodeKey === nodeKey ||
                            networkData.edges.some((e) => e.person === p && `o:${e.org}` === hoveredNodeKey);
                          const highlighted = activeEdge?.person === p || isConnectedToHover;
                          const dimmed = isNodeHovered && !isConnectedToHover;
                          return (
                            <g
                              key={`np-${p}`}
                              onMouseEnter={() => setHoveredNodeKey(nodeKey)}
                              onMouseLeave={() => setHoveredNodeKey(null)}
                              onClick={() => {
                                setSelectedActorKey(`person:${p}`);
                                setSubView('index');
                              }}
                              className="cursor-pointer"
                              opacity={dimmed ? 0.25 : 1}
                            >
                              <circle
                                cx={pos.x}
                                cy={pos.y}
                                r={highlighted ? 7.5 : 5.5}
                                fill={highlighted ? '#1D4ED8' : '#0F172A'}
                              />
                              <text
                                x={pos.x - 14}
                                y={pos.y + 4}
                                textAnchor="end"
                                className="fill-[#0F172A] text-[12px] font-semibold"
                              >
                                {p}
                              </text>
                            </g>
                          );
                        })}

                        {/* Organization Nodes */}
                        {networkData.orgs.map((o) => {
                          const pos = oCoords.get(o)!;
                          const nodeKey = `o:${o}`;
                          const isConnectedToHover =
                            hoveredNodeKey === nodeKey ||
                            networkData.edges.some((e) => e.org === o && `p:${e.person}` === hoveredNodeKey);
                          const highlighted = activeEdge?.org === o || isConnectedToHover;
                          const dimmed = isNodeHovered && !isConnectedToHover;
                          return (
                            <g
                              key={`no-${o}`}
                              onMouseEnter={() => setHoveredNodeKey(nodeKey)}
                              onMouseLeave={() => setHoveredNodeKey(null)}
                              onClick={() => {
                                setSelectedActorKey(`organization:${o}`);
                                setSubView('index');
                              }}
                              className="cursor-pointer"
                              opacity={dimmed ? 0.25 : 1}
                            >
                              <rect
                                x={pos.x - 5}
                                y={pos.y - 5}
                                width={10}
                                height={10}
                                rx={2}
                                fill={highlighted ? '#0F172A' : '#1D4ED8'}
                              />
                              <text
                                x={pos.x + 14}
                                y={pos.y + 4}
                                textAnchor="start"
                                className="fill-[#0F172A] text-[12px] font-medium"
                              >
                                {o}
                              </text>
                            </g>
                          );
                        })}
                      </>
                    );
                  })()}
                </svg>
              )}
            </div>

            {/* Connection Inspector Panel */}
            <div className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-4">
              {activeEdge ? (
                <div>
                  <p className="font-mono-tabular text-xs font-medium text-blue-700">
                    Selected Connection · {activeEdge.cases.length}{' '}
                    {activeEdge.cases.length === 1 ? 'Shared Record' : 'Shared Records'}
                  </p>
                  <h3 className="font-display mt-2 text-lg font-bold text-slate-900">
                    {activeEdge.person}
                  </h3>
                  <p className="my-1 text-xs text-slate-400">connected to</p>
                  <h4 className="font-display text-base font-bold text-blue-700">{activeEdge.org}</h4>

                  <div className="mt-4 flex flex-wrap gap-3 border-b border-slate-200 pb-3 text-xs">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedActorKey(`person:${activeEdge.person}`);
                        setSubView('index');
                      }}
                      className="font-semibold text-slate-900 underline underline-offset-4 hover:text-blue-700"
                    >
                      Open Individual Profile
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedActorKey(`organization:${activeEdge.org}`);
                        setSubView('index');
                      }}
                      className="font-semibold text-blue-700 underline underline-offset-4 hover:text-blue-900"
                    >
                      Open Organization Profile
                    </button>
                  </div>

                  <div className="mt-4 max-h-[420px] space-y-3 overflow-y-auto pr-1">
                    {activeEdge.cases.map((c) => (
                      <div key={`edge-c-${c.id}`} className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                        <div className="flex items-center justify-between font-mono-tabular text-xs text-slate-500">
                          <span>{c.id}</span>
                          <span>{formatFullDate(c.date)}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => onInspectEntry(c)}
                          className="mt-1 text-left text-sm font-semibold text-slate-900 hover:text-blue-700"
                        >
                          {c.title}
                        </button>
                        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                          <div className="flex flex-wrap gap-2">
                            {c.sources.map((s, idx) => (
                              <a
                                key={`ecs-${c.id}-${idx}`}
                                href={s.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 font-medium text-blue-700 underline"
                              >
                                {s.name}
                                <ExternalLink className="h-3 w-3" />
                              </a>
                            ))}
                          </div>
                          <button
                            type="button"
                            onClick={() => onInspectEntry(c)}
                            className="inline-flex items-center gap-1 font-semibold text-blue-700 underline underline-offset-2"
                          >
                            Dossier
                            <ArrowUpRight className="h-3 w-3" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <p className="text-sm text-slate-500">Select any connecting line in the graph to inspect shared entries.</p>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
