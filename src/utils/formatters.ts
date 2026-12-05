import type { EntryStatus, TrackerEntry } from '../types';

const FULL_MONTH_FORMATTER = new Intl.DateTimeFormat('en-US', {
  year: 'numeric',
  month: 'long',
  day: 'numeric',
  timeZone: 'UTC',
});

const MONTH_YEAR_FORMATTER = new Intl.DateTimeFormat('en-US', {
  year: 'numeric',
  month: 'long',
  timeZone: 'UTC',
});

const CURRENCY_FORMATTER = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
});

const CURRENCY_EXACT_FORMATTER = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatFullDate(isoDate: string): string {
  const parts = isoDate.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return isoDate;
  const dt = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2]));
  return FULL_MONTH_FORMATTER.format(dt);
}

export function formatMonthYear(yearMonth: string): string {
  const [y, m] = yearMonth.split('-').map(Number);
  if (!y || !m) return yearMonth;
  const dt = new Date(Date.UTC(y, m - 1, 1));
  return MONTH_YEAR_FORMATTER.format(dt);
}

export function formatCurrency(amount: number): string {
  if (Number.isInteger(amount)) {
    return CURRENCY_FORMATTER.format(amount);
  }
  return CURRENCY_EXACT_FORMATTER.format(amount);
}

export function formatSpelledOutMagnitude(amount: number): string {
  if (amount >= 1_000_000_000) {
    return `${(amount / 1_000_000_000).toFixed(2)} billion United States Dollars`;
  }
  if (amount >= 1_000_000) {
    return `${(amount / 1_000_000).toFixed(2)} million United States Dollars`;
  }
  return `${CURRENCY_FORMATTER.format(amount)} United States Dollars`;
}

export function expandFormalEntityName(raw: string): string {
  return raw
    .replace(/\bMAGA INC\.?/gi, 'Make America Great Again Incorporated')
    .replace(/\bPAC\b/gi, 'Political Action Committee')
    .replace(/\bCORP\.?(?=\s|$|,)/gi, 'Corporation')
    .replace(/\bINC\.?(?=\s|$|,)/gi, 'Incorporated')
    .replace(/\bLLC\b/gi, 'Limited Liability Company')
    .replace(/\bB\.I\.\s+INCORPORATED/gi, 'Behavioral Interventions Incorporated');
}

export function getStatusAccentClass(status: EntryStatus): string {
  switch (status) {
    case 'court ruling':
      return 'text-blue-700';
    case 'official finding':
      return 'text-emerald-700';
    case 'ongoing investigation':
      return 'text-amber-700';
    case 'documented fact':
      return 'text-slate-900';
    case 'allegation':
      return 'text-red-700';
  }
}

export function getStatusMarkerColor(status: EntryStatus): string {
  switch (status) {
    case 'court ruling':
      return '#1D4ED8';
    case 'official finding':
      return '#15803D';
    case 'ongoing investigation':
      return '#B45309';
    case 'documented fact':
      return '#0F172A';
    case 'allegation':
      return '#B91C1C';
  }
}

function escapeCsvField(value: string): string {
  if (/[",\n\r]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

export function entriesToCsvString(entries: TrackerEntry[]): string {
  const headers = [
    'id',
    'date',
    'title',
    'category',
    'status',
    'status_basis',
    'amount_usd',
    'amount_basis',
    'persons',
    'organizations',
    'summary',
    'sources',
  ];
  const lines = [headers.join(',')];
  for (const e of entries) {
    const row = [
      e.id,
      e.date,
      e.title,
      e.category,
      e.status,
      e.status_basis,
      e.amount_usd === null ? '' : String(e.amount_usd),
      e.amount_basis === null ? '' : e.amount_basis,
      e.persons.map((p) => `${p.name} (${p.role})`).join('; '),
      e.organizations.join('; '),
      e.summary,
      e.sources.map((s) => `${s.name}: ${s.url}`).join('; '),
    ];
    lines.push(row.map(escapeCsvField).join(','));
  }
  return lines.join('\r\n');
}

export function triggerFileDownload(content: string, filename: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
