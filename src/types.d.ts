// Shapes shared by the browser modules. Read by `npm run typecheck`; never published.

export type ResourceType = "school" | "event" | "facility" | "other";
export type Scope = "regional" | "nationwide" | "adjacent" | "unknown";
export type OperationalStatus = "current" | "ended" | "needs_review";
export type Confidence = "high" | "medium" | "low";
export type Labels = Readonly<Record<string, string>>;

export interface OperationalReview {
  id: string;
  checked_at: string;
  next_review_at: string;
  reason: string;
  evidence_ids: string[];
}

/** One archival record of data/site.v3.json. */
export interface Entry {
  id: string;
  name: string;
  region_id: string;
  category: string;
  resource_type: ResourceType;
  scope: Scope;
  operator: string;
  school_level: string;
  district: string;
  address: string | null;
  subtype: string | null;
  subtype_note?: string | null;
  year: string | number;
  games: string[];
  notes: string;
  public_note: string;
  theme_link: number[] | null;
  confidence: Confidence | null;
  lat: number | null;
  lng: number | null;
  off_map: boolean;
  source_ids: string[];
  operational_status: OperationalStatus;
  status_checked_at: string | null;
  status_provenance: string | null;
  review: { status: string; reason: string };
  operational_review?: OperationalReview;
}

/** An entry joined with its region name and sources for search and display. */
export interface CaseEntry extends Entry {
  region_name: string;
  source_kind: Source["kind"];
  search_sources: Source[];
}

export interface Source {
  id: string;
  entry_id: string;
  raw: string;
  urls: string[];
  kind: "raw_source";
  verification_status: "needs_review" | "verified" | "rejected";
  checked_at: string | null;
}

export interface Region {
  id: string;
  name: string;
  short_name: string;
  boundary_source: string;
  boundary_license: string;
}

export interface CategoryCount {
  category: string;
  count: number;
}

export interface NegativeEvidence {
  id: string;
  region_id: string;
  school_level: string;
  query: string;
  source: string;
  finding: string;
  date_accessed: string;
  confidence: string;
}

export interface DataGap {
  id: string;
  region_id: string;
  category: string;
  school_level: string;
  gap: string;
  next_check: string;
  evidence_ids: string[];
  date_accessed: string;
  confidence?: string;
}

export interface TypologyAxis {
  axis: string;
  values: string[];
  rationale: string;
}

export type SiteNote = string | { id: string; note: string; date_accessed?: string };

/** The complete archival payload. */
export interface Site {
  schema_version: number;
  meta: {
    entry_count: number;
    region_count: number;
    coord_source: string;
    data_updated_at: string;
    last_reviewed_at?: string | null;
    validation_as_of?: string | null;
  };
  regions: Region[];
  entries: Entry[];
  sources: Source[];
  negative_evidence: NegativeEvidence[];
  data_gaps: DataGap[];
  site_notes: SiteNote[];
  typology_axes: TypologyAxis[];
  coverage_by_category: CategoryCount[];
}

/** The site without reference records, plus how many were set aside. */
export interface CaseSite extends Site {
  archival_count: number;
  reference_count: number;
}

export type MultiField = "category" | "schoolLevel" | "theme" | "scope" | "status" | "reviewState";

export interface MapLoadState {
  status: string;
  region: string | null;
  error: string | null;
  generation: number;
}

export interface AppState extends Record<MultiField, readonly string[]> {
  view: string;
  region: string | null;
  type: string | null;
  query: string;
  sort: string | null;
  entry: string | null;
  mapLoadState: MapLoadState;
}

export type Action =
  | { type: "HYDRATE"; state: Partial<AppState> }
  | { type: "SET_VIEW"; view: unknown }
  | { type: "SET_REGION"; region: unknown }
  | { type: "SET_TYPE"; resourceType: unknown }
  | { type: "SET_QUERY"; query: unknown }
  | { type: "SET_FILTER"; field: MultiField; values: unknown }
  | { type: "SET_SORT"; sort: unknown }
  | { type: "SET_ENTRY"; entry: unknown }
  | { type: "SET_MAP_LOAD_STATE"; mapLoadState: Partial<MapLoadState> }
  | { type: "RESET_FILTERS" };

export interface ActionCreators {
  hydrate: (state: Partial<AppState>) => Action;
  setView: (view: string) => Action;
  setRegion: (region: string | null) => Action;
  setType: (resourceType: string | null) => Action;
  setQuery: (query: string) => Action;
  setFilter: (field: MultiField, values: string[]) => Action;
  setSort: (sort: string | null) => Action;
  setEntry: (entry: string | null) => Action;
  setMapLoadState: (mapLoadState: Partial<MapLoadState>) => Action;
  resetFilters: () => Action;
}

export interface UrlOptions {
  allowed: Record<string, readonly string[]>;
  entries: readonly (string | { id: string })[];
}

export type LocationLike = Partial<Pick<Location, "pathname" | "search" | "hash">> | null | undefined;

export interface MatrixRow {
  regionId: string;
  regionName: string;
  cells: CategoryCount[];
  total: number;
}

export interface Matrix {
  categories: string[];
  rows: MatrixRow[];
  columnTotals: CategoryCount[];
  grandTotal: number;
}

export type SelectCases = (target: { regionId?: string | null; category?: string | null }) => void;

/** One region of the national map: density is the legend step, 0 to 5. */
export interface RegionSummary {
  id: string;
  name: string;
  shortName: string;
  total: number;
  density: number;
  categoryTotals: CategoryCount[];
  entries: Entry[];
  featured: Entry[];
}

export interface Landscape {
  regions: RegionSummary[];
  byId: Map<string, RegionSummary>;
  total: number;
  maximum: number;
  step: number;
  nationalCategoryTotals: CategoryCount[];
  topRegions: RegionSummary[];
}

export interface NationalMap {
  schema_version: number;
  view_box: string;
  /** Turns longitude and latitude into the coordinates of `path`, for data laid over the outlines. */
  projection: Pick<Projection, "minX" | "maxY" | "scale" | "offsetX" | "offsetY">;
  regions: { id: string; path: string }[];
  /** Names of places too small to recognise from their outline. */
  places: { name: string; region_id: string; x: number; y: number }[];
}

export interface ViewBox { x: number; y: number; width: number; height: number }
export interface MapArea { left: number; top: number; width: number; height: number }
/** What the choice between the relief map and the flat one depends on. */
export interface MapCondition {
  available: boolean;
  forcedColours: boolean;
  choice: string | null;
  saveData: boolean;
  moreContrast: boolean;
  slow: boolean;
}
/** One straight piece of a region's outline, in map units, with the area inside that whole ring. */
export interface MapEdge { region: string; ax: number; ay: number; bx: number; by: number; area: number }

export interface Polygon { type: "Polygon"; coordinates: number[][][] }
export interface MultiPolygon { type: "MultiPolygon"; coordinates: number[][][][] }
export interface Feature { type: "Feature"; geometry: GeoJson }
export interface FeatureCollection { type: "FeatureCollection"; features: Feature[] }
export type GeoJson = Polygon | MultiPolygon | Feature | FeatureCollection;

export interface Projection {
  bounds: readonly number[];
  width: number;
  height: number;
  padding: number;
  scale: number;
  offsetX: number;
  offsetY: number;
  minX: number;
  minY: number;
  maxY: number;
}

export type ProjectionOptions = Partial<Pick<Projection, "width" | "height" | "padding">>;

/** Elements of index.html that src/app.js drives. */
export interface AppElements {
  region: HTMLSelectElement;
  search: HTMLInputElement;
  typeFilter: HTMLSelectElement;
  schoolLevel: HTMLSelectElement;
  status: HTMLSelectElement;
  reviewState: HTMLSelectElement;
  scope: HTMLSelectElement;
  sort: HTMLSelectElement;
  reset: HTMLButtonElement;
  cards: HTMLElement;
  count: HTMLElement;
  visible: HTMLElement;
  loadMore: HTMLButtonElement;
  live: HTMLElement;
  activeFilters: HTMLElement;
  categoryActions: HTMLElement;
  detail: HTMLDialogElement;
  detailContent: HTMLElement;
  back: HTMLButtonElement;
  mapContext: HTMLElement;
  nationalMap: SVGSVGElement;
  mapReadout: HTMLElement;
  regionShortcuts: HTMLElement;
  browseTab: HTMLButtonElement;
  compareTab: HTMLButtonElement;
  browseView: HTMLElement;
  compareView: HTMLElement;
  tabs: HTMLElement;
  matrix: HTMLElement;
  filterPanel: HTMLDialogElement;
  filterTrigger: HTMLButtonElement;
  filterCount: HTMLElement;
  filterClose: HTMLButtonElement;
  filterResult: HTMLButtonElement;
  advancedFilters: HTMLDetailsElement;
  statRibbon: HTMLElement;
  editorialInsights: HTMLElement;
  featuredStories: HTMLElement;
  dataUpdatedAt: HTMLTimeElement;
  explorer: HTMLElement;
  browsePanel: HTMLElement;
  showMap: HTMLButtonElement;
  showList: HTMLButtonElement;
  paneCount: HTMLElement;
  clearResults: HTMLButtonElement;
  mapLegend: HTMLElement;
  resultsSurface: HTMLElement;
  expandResults: HTMLButtonElement;
  regionPicker: HTMLDetailsElement;
  workspace: HTMLElement;
}
