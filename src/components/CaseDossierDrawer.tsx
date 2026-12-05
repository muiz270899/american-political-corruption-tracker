import React, { useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, ExternalLink, Scale, Building2, Users, FileCheck2 } from 'lucide-react';
import type { TrackerEntry } from '../types';
import {
  formatCurrency,
  formatFullDate,
  formatSpelledOutMagnitude,
  getStatusAccentClass,
  getStatusMarkerColor,
} from '../utils/formatters';

interface CaseDossierDrawerProps {
  entry: TrackerEntry | null;
  onClose: () => void;
  onSelectPerson: (name: string) => void;
  onSelectOrganization: (name: string) => void;
}

export const CaseDossierDrawer: React.FC<CaseDossierDrawerProps> = ({
  entry,
  onClose,
  onSelectPerson,
  onSelectOrganization,
}) => {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    if (entry) {
      window.addEventListener('keydown', onKeyDown);
    }
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [entry, onClose]);

  return (
    <AnimatePresence>
      {entry && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex justify-end bg-slate-900/40 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="drawer-case-title"
        >
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 32, stiffness: 320 }}
            onClick={(event) => event.stopPropagation()}
            className="flex h-full w-full max-w-2xl flex-col overflow-y-auto border-l border-slate-200 bg-white shadow-2xl"
          >
            {/* Sticky Drawer Header */}
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white/95 px-6 py-4 backdrop-blur-sm">
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs">
                <span className="font-mono-tabular font-semibold text-slate-900">{entry.id}</span>
                <span className="text-slate-300">·</span>
                <time dateTime={entry.date} className="font-mono-tabular text-slate-500">
                  {formatFullDate(entry.date)}
                </time>
                <span className="text-slate-300">·</span>
                <span className={`inline-flex items-center gap-1.5 font-semibold ${getStatusAccentClass(entry.status)}`}>
                  <span
                    className="inline-block h-2 w-2 rounded-xs"
                    style={{ backgroundColor: getStatusMarkerColor(entry.status) }}
                    aria-hidden="true"
                  />
                  {entry.status}
                </span>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close case dossier"
                className="rounded-lg border border-slate-200 bg-white p-2 text-slate-500 transition-colors hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Body */}
            <div className="divide-y divide-slate-200 px-6 py-6 sm:px-8">
              <div className="pb-6">
                <p className="text-xs font-semibold text-blue-700 capitalize">{entry.category}</p>
                <h2 id="drawer-case-title" className="font-display mt-1.5 text-2xl font-bold leading-snug text-slate-900">
                  {entry.title}
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
                  {entry.summary}
                </p>
              </div>

              {/* Status Justification */}
              <div className="py-5">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                  <FileCheck2 className="h-4 w-4 text-blue-700" />
                  <span>Basis for Status Classification ({entry.status})</span>
                </div>
                <p className="mt-2 text-sm leading-relaxed text-slate-800">{entry.status_basis}</p>
              </div>

              {/* Sourced Monetary Amount */}
              {entry.amount_usd !== null && entry.amount_basis && (
                <div className="py-5">
                  <p className="text-xs font-semibold text-slate-500">Sourced Monetary Figure</p>
                  <p className="font-mono-tabular mt-1 text-2xl font-bold text-blue-700">
                    {formatCurrency(entry.amount_usd)}
                  </p>
                  <p className="text-xs text-slate-500">{formatSpelledOutMagnitude(entry.amount_usd)}</p>
                  <p className="mt-2.5 text-sm leading-relaxed text-slate-700">{entry.amount_basis}</p>
                </div>
              )}

              {/* Named Persons and Organizations */}
              <div className="grid gap-6 py-5 sm:grid-cols-2">
                <div>
                  <div className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                    <Users className="h-4 w-4 text-blue-700" />
                    <span>Named Individuals</span>
                  </div>
                  <ul className="mt-3 space-y-2.5 text-sm">
                    {entry.persons.map((person) => (
                      <li key={`drawer-p-${person.name}`}>
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onSelectPerson(person.name);
                          }}
                          className="font-semibold text-slate-900 underline decoration-slate-300 underline-offset-4 hover:text-blue-700"
                        >
                          {person.name}
                        </button>
                        <p className="mt-0.5 text-xs text-slate-500">{person.role}</p>
                      </li>
                    ))}
                  </ul>
                </div>

                <div>
                  <div className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                    <Building2 className="h-4 w-4 text-blue-700" />
                    <span>Organizations and Agencies</span>
                  </div>
                  <ul className="mt-3 space-y-2 text-sm">
                    {entry.organizations.map((org) => (
                      <li key={`drawer-o-${org}`}>
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onSelectOrganization(org);
                          }}
                          className="text-left font-medium text-blue-700 underline decoration-blue-200 underline-offset-4 hover:text-blue-900"
                        >
                          {org}
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Verified Sources */}
              <div className="py-5">
                <p className="text-xs font-semibold text-slate-700">
                  Verified Primary and Watchdog Sources ({entry.sources.length})
                </p>
                <div className="mt-3 space-y-2">
                  {entry.sources.map((src, idx) => (
                    <a
                      key={`drawer-s-${idx}`}
                      href={src.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm font-semibold text-blue-700 transition-colors hover:border-blue-600 hover:bg-blue-50/40"
                    >
                      <span className="truncate">{src.name}</span>
                      <ExternalLink className="h-4 w-4 shrink-0" />
                    </a>
                  ))}
                </div>
              </div>

              {/* Presumption of Innocence Reminder */}
              <div className="flex items-start gap-2.5 pt-5 text-xs leading-relaxed text-slate-500">
                <Scale className="mt-0.5 h-4 w-4 shrink-0 text-blue-700" />
                <p>
                  Inclusion in this record does not constitute a judicial determination of guilt. All named individuals
                  are presumed innocent unless and until a court rules otherwise.
                </p>
              </div>
            </div>
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
