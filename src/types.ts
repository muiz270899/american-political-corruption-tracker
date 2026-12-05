export type Category =
  | 'retaliation / weaponization'
  | 'misuse of office'
  | 'ethics violation'
  | 'conflict of interest'
  | 'pardons / clemency'
  | 'law enforcement interference'
  | 'campaign finance'
  | 'emoluments / foreign payments'
  | 'contracting / procurement'
  | 'other';

export type EntryStatus =
  | 'allegation'
  | 'documented fact'
  | 'ongoing investigation'
  | 'official finding'
  | 'court ruling';

export interface PersonRole {
  name: string;
  role: string;
}

export interface EntrySource {
  name: string;
  url: string;
}

export interface TrackerEntry {
  id: string;
  date: string;
  title: string;
  summary: string;
  persons: PersonRole[];
  organizations: string[];
  category: Category;
  status: EntryStatus;
  status_basis: string;
  amount_usd: number | null;
  amount_basis: string | null;
  sources: EntrySource[];
}

export interface FecCommitteeRecord {
  committee_id: string;
  name: string;
  cycle: number;
  receipts: number;
  disbursements: number;
  cash_on_hand_end_period: number;
  url: string;
}

export interface UsaSpendingAwardRecord {
  vendor_query: string;
  award_id: string;
  recipient_name: string;
  amount_usd: number;
  agency: string;
  start_date: string;
  url: string;
}

export interface NonprofitFilingRecord {
  name: string;
  ein: number;
  tax_prd_yr: number;
  totrevenue: number;
  totfuncexpns: number;
  url: string;
}

export interface Layer2Dataset {
  fec_committees: FecCommitteeRecord[];
  usaspending_awards: UsaSpendingAwardRecord[];
  nonprofits: NonprofitFilingRecord[];
}

export type ViewTab = 'registry' | 'timeline' | 'money' | 'directory' | 'methodology';

export const ALL_CATEGORIES: Category[] = [
  'retaliation / weaponization',
  'misuse of office',
  'ethics violation',
  'conflict of interest',
  'pardons / clemency',
  'law enforcement interference',
  'campaign finance',
  'emoluments / foreign payments',
  'contracting / procurement',
  'other',
];

export const ALL_STATUSES: EntryStatus[] = [
  'allegation',
  'documented fact',
  'ongoing investigation',
  'official finding',
  'court ruling',
];
