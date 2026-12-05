import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Download, FileSpreadsheet, FileJson, X, ExternalLink } from 'lucide-react';
import type { TrackerEntry } from '../types';
import { entriesToCsvString, triggerFileDownload } from '../utils/formatters';

interface DatasetModalProps {
  isOpen: boolean;
  onClose: () => void;
  entries: TrackerEntry[];
}

export const DatasetModal: React.FC<DatasetModalProps> = ({ isOpen, onClose, entries }) => {
  const handleDownloadJson = () => {
    const jsonText = JSON.stringify(entries, null, 2);
    triggerFileDownload(jsonText, 'entries.json', 'application/json;charset=utf-8');
  };

  const handleDownloadCsv = () => {
    const csvText = entriesToCsvString(entries);
    triggerFileDownload(csvText, 'entries.csv', 'text/csv;charset=utf-8');
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="dataset-modal-title"
        >
          <motion.div
            initial={{ opacity: 0, y: 12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.98 }}
            transition={{ duration: 0.2 }}
            onClick={(event) => event.stopPropagation()}
            className="w-full max-w-2xl rounded-xl border border-slate-200 bg-white p-6 shadow-2xl sm:p-8"
          >
            <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4">
              <div>
                <p className="text-xs font-medium text-blue-700">
                  Public Data Release · Massachusetts Institute of Technology License
                </p>
                <h2 id="dataset-modal-title" className="font-display mt-1 text-2xl font-bold text-slate-900">
                  Download Verified Public Dataset
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close download dialog"
                className="rounded-lg border border-slate-200 bg-white p-2 text-slate-500 transition-colors hover:bg-slate-50 hover:text-slate-900"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="mt-4 text-sm leading-relaxed text-slate-600">
              Every record in this tracker is published in open machine-readable formats containing {entries.length}{' '}
              structured cases from January 20, 2025 through December 4, 2026. All source web links, status bases, and
              dollar-amount citations are preserved for independent audit.
            </p>

            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-5">
                <div className="flex items-center gap-2 text-slate-900">
                  <FileJson className="h-5 w-5 text-blue-700" />
                  <h3 className="font-semibold">JavaScript Object Notation</h3>
                </div>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  Complete structured array including nested person roles, organization lists, status basis citations,
                  and source arrays (<span className="font-mono-tabular text-slate-800">data/entries.json</span>).
                </p>
                <div className="mt-4 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={handleDownloadJson}
                    className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-800"
                  >
                    <Download className="h-4 w-4" />
                    Download JavaScript Object Notation
                  </button>
                  <a
                    href="./data/entries.json"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 underline underline-offset-4 hover:text-slate-900"
                  >
                    Open raw file
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-5">
                <div className="flex items-center gap-2 text-slate-900">
                  <FileSpreadsheet className="h-5 w-5 text-blue-700" />
                  <h3 className="font-semibold">Comma-Separated Values</h3>
                </div>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  Flat spreadsheet table compatible with spreadsheet editors, R, and Python analysis tools (
                  <span className="font-mono-tabular text-slate-800">data/entries.csv</span>).
                </p>
                <div className="mt-4 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={handleDownloadCsv}
                    className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-800 transition-colors hover:border-slate-900 hover:bg-slate-900 hover:text-white"
                  >
                    <Download className="h-4 w-4" />
                    Download Comma-Separated Values
                  </button>
                  <a
                    href="./data/entries.csv"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 underline underline-offset-4 hover:text-slate-900"
                  >
                    Open raw file
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              </div>
            </div>

            <div className="mt-6 border-t border-slate-200 pt-4 text-xs leading-relaxed text-slate-500">
              Fields included:{' '}
              <span className="font-mono-tabular text-slate-800">
                id, date, title, summary, persons, organizations, category, status, status_basis, amount_usd,
                amount_basis, sources
              </span>
              . Validate schema parity and live hyperlinks at any time using{' '}
              <span className="font-mono-tabular text-slate-800">python3 tools/validate.py</span>.
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
