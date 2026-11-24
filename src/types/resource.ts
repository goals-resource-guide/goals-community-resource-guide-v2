export interface CategoryDef {
  id: string;
  label: string;
  description: string;
  group: string;
  icon: string;
}

export interface CategoryGroup {
  name: string;
  icon: string;
  categories: string[];
}

export interface ResourceSignals {
  freeOrNoCost: boolean;
  walkIn: boolean;
  multilingual: boolean;
  section8: boolean;
  medicaidOrSnap: boolean;
  crisis247: boolean;
  dialablePhone: string | null;
  mapsQuery: string | null;
}

export interface ResourceItem {
  id: number;
  name: string;
  rawCategory: string;
  primary: string;
  tags: string[];
  county: string;
  city: string;
  address: string;
  phone: string;
  website: string;
  details: string;
  signals: ResourceSignals;
}

export interface RawResourceItem {
  id: number;
  name: string;
  rawCategory: string;
  primary: string;
  tags: string[];
  county: string;
  city: string;
  address: string;
  phone: string;
  website: string;
  details: string;
}

export interface SnapshotPayload {
  generatedAt: string;
  sourceSheetUrl: string;
  groups: CategoryGroup[];
  categories: CategoryDef[];
  resources: RawResourceItem[];
}

export type SortMode = 'relevance' | 'az' | 'za' | 'county';

export type SignalFilterKey =
  | 'hasPhone'
  | 'freeOrNoCost'
  | 'walkIn'
  | 'multilingual'
  | 'section8'
  | 'medicaidOrSnap';

export interface NeedSituation {
  id: string;
  label: string;
  shortLabel: string;
  description: string;
  categories: string[];
  urgent?: boolean;
}
