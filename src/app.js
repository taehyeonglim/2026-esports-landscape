/** @import { Action, AppElements, AppState, CaseEntry, CaseSite, Entry, Landscape, Matrix, NationalMap, Region, Site, Source } from "./types.js" */
import { caseSite } from "./record-scope.js";
import { REVIEW_LABELS } from "./review-status.js";
import { actions, appReducer, createAppState, normalizeMulti } from "./state.js";
import { decodeUrl, encodeUrl } from "./url-codec.js";
import { filterEntries } from "./search.js";
import { CONFIDENCE_LABELS, OPERATIONAL_STATUS_LABELS, SCOPE_LABELS, SORT_LABELS, SOURCE_LABELS, TYPE_LABELS, renderCards } from "./cards.js";
import { renderDetail } from "./detail.js";
import { renderStatRibbon } from "./stat-ribbon.js";
import { matrixModel, renderMatrix } from "./matrix.js";
import { editorialModel, renderEditorial } from "./editorial.js";
import { landscapeModel, renderMapLegend, renderMapReadout, renderNationalMap, renderRegionShortcuts, updateNationalMap } from "./landscape.js";
import { initialPane, panelMode } from "./explorer-view.js";

const baseUrl = new URL("./", document.baseURI).href;
/** @type {(id: string) => any} AppElements gives each lookup its element type. */
const byId = (id) => document.getElementById(id);
/** @type {Readonly<AppElements>} */
const elements = Object.freeze({
  region: byId("region-select"),
  search: byId("entry-search"),
  typeFilter: byId("type-filter"),
  schoolLevel: byId("school-level-filter"),
  status: byId("status-filter"),
  reviewState: byId("review-state-filter"),
  scope: byId("scope-filter"),
  sort: byId("sort-filter"),
  reset: byId("reset-filters"),
  cards: byId("result-list"),
  count: byId("result-count"),
  visible: byId("result-visible"),
  loadMore: byId("load-more"),
  live: byId("live-status"),
  activeFilters: byId("active-filters"),
  categoryActions: /** @type {HTMLElement} */ (document.querySelector(".category-actions")),
  detail: byId("detail-panel"),
  detailContent: byId("detail-content"),
  back: byId("detail-back"),
  mapContext: byId("map-context"),
  nationalMap: byId("national-map"),
  mapReadout: byId("map-readout"),
  regionShortcuts: byId("region-shortcuts"),
  browseTab: byId("browse-tab"),
  compareTab: byId("compare-tab"),
  browseView: byId("browse-view"),
  compareView: byId("compare-view"),
  tabs: /** @type {HTMLElement} */ (document.querySelector(".workspace-tabs")),
  matrix: byId("compare-matrix"),
  filterPanel: byId("filter-panel"),
  filterTrigger: byId("mobile-filter-trigger"),
  filterCount: byId("mobile-filter-count"),
  filterClose: byId("filter-panel-close"),
  filterResult: byId("filter-panel-result"),
  advancedFilters: /** @type {HTMLDetailsElement} */ (document.querySelector(".advanced-filters")),
  statRibbon: byId("stat-ribbon"),
  editorialInsights: byId("editorial-insights"),
  featuredStories: byId("featured-stories"),
  dataUpdatedAt: byId("data-updated-at"),
  explorer: byId("explorer-layout"),
  browsePanel: byId("browse-panel"),
  showMap: byId("show-map"),
  showList: byId("show-list"),
  paneCount: byId("pane-count"),
  clearResults: byId("clear-results-filters"),
  mapLegend: byId("map-legend"),
  resultsSurface: byId("results-surface"),
  expandResults: byId("expand-results"),
  regionPicker: byId("region-picker"),
  workspace: byId("workspace"),
});

const PAGE_SIZE = 12;
const mobileQuery = matchMedia("(max-width: 1023px)");
const shortQuery = matchMedia("(max-height: 540px)");
let state = createAppState();
/** @type {CaseSite} */
let data;
/** @type {CaseEntry[]} */
let entries = [];
/** @type {Landscape} */
let landscape;
/** @type {Matrix} */
let comparisonModel;
let matrixRendered = false;
let filterModalActive = false;
let detailModalActive = false;
/** @type {Map<string | null, CaseEntry>} */
let entryById = new Map();
/** @type {ReturnType<typeof setTimeout> | undefined} */
let searchTimer;
let visibleCount = PAGE_SIZE;
/** @type {string | null} */
let lastEntryTriggerId = null;
/** @type {"list" | "map"} */
let pane = "map";
let expanded = false;
/** @type {AppState | null} */
let filterDraft = null;
let mapMaximum = 1;
/** @type {{ top: number, page: number, count: number, expanded: boolean } | null} */
let resultPosition = null;
/** @type {ReturnType<typeof import("./map-view.js").createMapView> | undefined} */
let mapView;
/** @type {string | null} */
let renderedDetailId = null;

/** Nearest ancestor of a delegated event's target. @param {Event} event @param {string} selector @returns {HTMLElement | null} */
const closest = (event, selector) => /** @type {Element} */ (event.target).closest(selector);

function populateStaticSelects() {
  populateSelect(elements.typeFilter, Object.entries(TYPE_LABELS).map(([value, label]) => ({ value, label })));
  populateSelect(elements.scope, Object.entries(SCOPE_LABELS).map(([value, label]) => ({ value, label })));
  populateSelect(elements.sort, Object.entries(SORT_LABELS).map(([value, label]) => ({ value, label })));
}

class DataRequestError extends Error {
  /** @param {string} message @param {unknown} [cause] */
  constructor(message, cause) { super(message, { cause }); this.name = "DataRequestError"; }
}

class DataJsonError extends Error {
  /** @param {string} message @param {unknown} [cause] */
  constructor(message, cause) { super(message, { cause }); this.name = "DataJsonError"; }
}

class DataIntegrityError extends Error {
  /** @param {string} message */
  constructor(message) { super(message); this.name = "DataIntegrityError"; }
}

/** @param {any} value @param {string} label */
function requireRecord(value, label) {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new DataIntegrityError(`${label} must be an object.`);
  return value;
}

/** @param {unknown} value @param {string} label */
function requireId(value, label) {
  if (typeof value !== "string" || value.trim() === "") throw new DataIntegrityError(`${label} must have a non-empty id.`);
  return value;
}

/** @param {unknown[]} records @param {string} label @returns {Set<string>} */
function uniqueIds(records, label) {
  const ids = new Set();
  records.forEach((record, index) => {
    const id = requireId(requireRecord(record, `${label}[${index}]`).id, `${label}[${index}]`);
    if (ids.has(id)) throw new DataIntegrityError(`${label} contains duplicate id "${id}".`);
    ids.add(id);
  });
  return ids;
}

/** @param {unknown} payload */
function validatePublicData(payload) {
  /** @type {Site} */
  const site = requireRecord(payload, "site.v3.json");
  if (site.schema_version !== 3) throw new DataIntegrityError("schema_version must be 3.");
  if (!Array.isArray(site.entries) || site.entries.length < 230 || site.meta?.entry_count !== site.entries.length) throw new DataIntegrityError("entries must match the published entry count and retain the 230-entry baseline.");
  if (typeof site.meta?.data_updated_at !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(site.meta.data_updated_at)) throw new DataIntegrityError("meta.data_updated_at must be a valid date.");
  if (!Array.isArray(site.regions) || site.regions.length !== 17) throw new DataIntegrityError("regions must contain exactly 17 records.");
  if (!Array.isArray(site.sources)) throw new DataIntegrityError("sources must be an array.");

  const regionIds = uniqueIds(site.regions, "regions");
  const entryIds = uniqueIds(site.entries, "entries");
  const sourceIds = uniqueIds(site.sources, "sources");
  const sourceById = new Map(site.sources.map((source) => [source.id, source]));
  site.regions.forEach((region, index) => {
    if (typeof region.name !== "string" || region.name.trim() === "") throw new DataIntegrityError(`regions[${index}] requires a public name.`);
  });

  site.entries.forEach((entry, index) => {
    requireRecord(entry, `entries[${index}]`);
    if (typeof entry.name !== "string" || entry.name.trim() === "") throw new DataIntegrityError(`entries[${index}] requires a public name.`);
    if (typeof entry.category !== "string" || entry.category.trim() === "") throw new DataIntegrityError(`entries[${index}] requires a public category.`);
    if (!TYPE_LABELS[entry.resource_type]) throw new DataIntegrityError(`entries[${index}] requires a supported resource_type.`);
    if (entry.confidence != null && !CONFIDENCE_LABELS[entry.confidence]) throw new DataIntegrityError(`entries[${index}] has an unsupported confidence.`);
    if (!regionIds.has(entry.region_id)) throw new DataIntegrityError(`entries[${index}] references an unknown region.`);
    if (!Array.isArray(entry.source_ids) || entry.source_ids.length === 0 || new Set(entry.source_ids).size !== entry.source_ids.length) {
      throw new DataIntegrityError(`entries[${index}] must reference unique sources.`);
    }
    entry.source_ids.forEach((sourceId) => {
      const source = sourceById.get(sourceId);
      if (!source || source.entry_id !== entry.id) throw new DataIntegrityError(`entries[${index}] has an invalid source owner.`);
    });
    if (typeof entry.operational_status !== "string" || !OPERATIONAL_STATUS_LABELS[entry.operational_status]) throw new DataIntegrityError(`entries[${index}] requires a supported operational_status.`);
    if (!SCOPE_LABELS[entry.scope]) throw new DataIntegrityError(`entries[${index}] requires a supported scope.`);
    if (typeof entry.public_note !== "string" || entry.public_note.trim() === "") throw new DataIntegrityError(`entries[${index}] requires a safe public_note.`);
    const reviewReason = entry.review?.reason;
    if (typeof reviewReason !== "string" || reviewReason.trim() === "") throw new DataIntegrityError(`entries[${index}] requires a status review reason.`);
    if (entry.operational_status === "needs_review") {
      if (entry.status_checked_at !== null || entry.status_provenance !== null) throw new DataIntegrityError(`entries[${index}] cannot claim verification metadata.`);
    } else if (
      typeof entry.status_checked_at !== "string"
      || !/^\d{4}-\d{2}-\d{2}$/.test(entry.status_checked_at)
      || typeof entry.status_provenance !== "string"
      || entry.status_provenance.trim() === ""
    ) {
      throw new DataIntegrityError(`entries[${index}] requires complete status verification.`);
    }
    if (entry.off_map !== !(entry.scope === "regional" && Number.isFinite(entry.lat) && Number.isFinite(entry.lng))) {
      throw new DataIntegrityError(`entries[${index}] has an unsafe map eligibility state.`);
    }
  });
  site.sources.forEach((source, index) => {
    requireRecord(source, `sources[${index}]`);
    if (!SOURCE_LABELS[source.kind]) throw new DataIntegrityError(`sources[${index}] requires a supported public kind.`);
    if (
      !Array.isArray(source.urls)
      || new Set(source.urls).size !== source.urls.length
      || source.urls.some((url) => typeof url !== "string" || !/^https?:\/\//.test(url))
    ) {
      throw new DataIntegrityError(`sources[${index}] requires unique HTTP(S) URLs.`);
    }
    if (!["needs_review", "verified", "rejected"].includes(source.verification_status)) throw new DataIntegrityError(`sources[${index}] requires a supported verification status.`);
    if (!entryIds.has(source.entry_id)) throw new DataIntegrityError(`sources[${index}] references an unknown entry.`);
    if (!site.entries.find((entry) => entry.id === source.entry_id)?.source_ids.includes(source.id)) throw new DataIntegrityError(`sources[${index}] is not linked by its entry.`);
  });
  if (sourceIds.size !== site.sources.length) throw new DataIntegrityError("sources must have unique ids.");
  return site;
}

/** @param {string} value */
function renderDataUpdatedAt(value) {
  const [year, month, day] = value.split("-");
  elements.dataUpdatedAt.textContent = `자료 반영일 ${year}.${month}.${day}`;
  elements.dataUpdatedAt.dateTime = value;
  byId("last-reviewed-at").textContent = data.meta.last_reviewed_at ? `최근 운영 상태 검토일 ${data.meta.last_reviewed_at}` : "운영 상태 검토일 미확인";
}

async function loadPublicData() {
  let response;
  try {
    response = await fetch(new URL("data/site.v3.json", baseUrl), { headers: { Accept: "application/json" } });
  } catch (cause) {
    throw new DataRequestError("Data request failed.", cause);
  }
  if (!response.ok) throw new DataRequestError(`Data request failed (${response.status}).`);
  try {
    return await response.json();
  } catch (cause) {
    throw new DataJsonError("Data response was not valid JSON.", cause);
  }
}

/** @returns {Promise<NationalMap>} */
async function loadNationalMap() {
  const response = await fetch(new URL("data/national-map.v1.json", baseUrl), { headers: { Accept: "application/json" } });
  if (!response.ok) throw new DataRequestError(`National map request failed (${response.status}).`);
  return response.json();
}

/** @param {unknown} error */
function reportStartError(error) {
  /** @type {Record<string, string>} */
  const messageByType = {
    DataRequestError: "데이터 요청에 실패했습니다. 잠시 후 다시 시도해 주세요.",
    DataJsonError: "데이터 응답을 읽을 수 없습니다. 잠시 후 다시 시도해 주세요.",
    DataIntegrityError: "공개 데이터 무결성 검증에 실패했습니다. 표시를 중단했습니다.",
  };
  const message = document.createElement("p");
  message.className = "empty-state data-error";
  message.textContent = messageByType[error instanceof Error ? error.name : ""] || "화면을 표시하는 중 오류가 발생했습니다.";
  elements.cards.replaceChildren(message);
  const retry = document.createElement("button");
  retry.type = "button";
  retry.textContent = "다시 불러오기";
  retry.addEventListener("click", () => location.reload());
  elements.cards.append(retry);
  pane = "list";
  expanded = true;
  renderPane();
  elements.explorer.classList.add("data-unavailable");
  elements.mapContext.hidden = true;
  elements.showMap.hidden = true;
  elements.showList.hidden = true;
  elements.expandResults.hidden = true;
  elements.filterTrigger.disabled = true;
  elements.compareTab.disabled = true;
  elements.loadMore.hidden = true;
  elements.mapReadout.textContent = "공개 데이터를 불러오지 못했습니다.";
  elements.count.textContent = "데이터를 표시할 수 없습니다.";
  elements.visible.textContent = "";
  elements.live.textContent = message.textContent;
  console.error("Public data startup error:", error);
}

/** @param {HTMLSelectElement} select @param {{ value: string, label: string }[]} values */
function populateSelect(select, values) {
  select.append(...values.map(({ value, label }) => {
    const option = document.createElement("option");
    option.value = value;
    option.textContent = label;
    return option;
  }));
}

/** @param {"category" | "schoolLevel" | "status"} key */
function optionValues(key) {
  if (key === "schoolLevel") return normalizeMulti(entries.map(entry => entry.school_level).filter(Boolean), key);
  const field = key === "status" ? "operational_status" : key;
  return [...new Set(entries.map((entry) => entry[field]).filter(Boolean).map(String))].sort((a, b) => a.localeCompare(b, "ko"));
}

function allowed() {
  return {
    region: data.regions.map((region) => region.id),
    type: ["school", "event", "facility", "other"],
    category: optionValues("category"),
    schoolLevel: optionValues("schoolLevel"),
    scope: Object.keys(SCOPE_LABELS),
    status: optionValues("status"),
    reviewState: Object.keys(REVIEW_LABELS),
    sort: Object.keys(SORT_LABELS),
    entry: entries.map((entry) => entry.id),
  };
}

function updateUrl(mode = "push") {
  const query = encodeUrl(state, { allowed: allowed(), entries });
  const url = `${location.pathname}${query}${location.hash}`;
  if (mode === "replace") history.replaceState(null, "", url);
  else history.pushState(null, "", url);
}

/** @param {Action} action */
function dispatch(action, historyMode = "push") {
  if (searchTimer) {
    clearTimeout(searchTimer);
    searchTimer = undefined;
    if (!["SET_QUERY", "HYDRATE", "RESET_FILTERS"].includes(action.type)) state = appReducer(state, actions.setQuery(elements.search.value));
  }
  if (action.type !== "SET_ENTRY" && !(action.type === "HYDRATE" && action.state.entry)) visibleCount = PAGE_SIZE;
  state = appReducer(state, action);
  if (!["SET_ENTRY", "HYDRATE"].includes(action.type)) state = { ...state, entry: null };
  if (action.type !== "SET_VIEW") pane = "list";
  updateUrl(historyMode);
  render();
}

/** @param {AppState} [filters] */
function sheetFilterCount(filters = state) {
  return filters.category.length
    + filters.schoolLevel.length
    + filters.status.length
    + filters.reviewState.length
    + filters.scope.length
    + Number(Boolean(filters.type))
    + Number(Boolean(filters.sort));
}

function activeFilterDescriptors() {
  const descriptors = [];
  if (state.query) descriptors.push({ key: "query", label: `검색: ${state.query}` });
  if (state.region) descriptors.push({ key: "region", label: `지역: ${landscape?.byId.get(state.region)?.name || state.region}` });
  if (state.type) descriptors.push({ key: "type", label: `유형: ${TYPE_LABELS[state.type]}` });
  state.category.forEach((value) => descriptors.push({ key: "category", label: `카테고리: ${value}` }));
  state.schoolLevel.forEach((value) => descriptors.push({ key: "schoolLevel", label: `학교급: ${value}` }));
  state.status.forEach((value) => descriptors.push({ key: "status", label: `상태: ${OPERATIONAL_STATUS_LABELS[value]}` }));
  state.reviewState.forEach((value) => descriptors.push({ key: "reviewState", label: `검토: ${REVIEW_LABELS[value]}` }));
  state.scope.forEach((value) => descriptors.push({ key: "scope", label: `범위: ${SCOPE_LABELS[value]}` }));
  if (state.sort) descriptors.push({ key: "sort", label: `정렬: ${SORT_LABELS[state.sort]}` });
  return descriptors;
}

function renderActiveFilters() {
  elements.activeFilters.replaceChildren(...activeFilterDescriptors().map(({ key, label }) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "active-filter";
    button.dataset.clearFilter = key;
    button.setAttribute("aria-label", `${label} 필터 제거`);
    button.textContent = label;
    return button;
  }));
  elements.clearResults.hidden = activeFilterDescriptors().length === 0;
}

function renderPane() {
  const mode = panelMode(pane, { compact: mobileQuery.matches, expanded, shortViewport: shortQuery.matches });
  elements.explorer.dataset.pane = pane;
  elements.explorer.dataset.panel = mode;
  elements.resultsSurface.hidden = mode === "closed";
  elements.showList.setAttribute("aria-expanded", String(mode !== "closed"));
  elements.expandResults.setAttribute("aria-expanded", String(mode === "expanded"));
  elements.expandResults.textContent = mode === "expanded" ? "지도 함께 보기" : "목록 확대";
}

function positionWorkspace() {
  // Scroll the page, not an inner heading: sheet/list scroll stays independent.
  elements.workspace.scrollIntoView({ block: "start", behavior: "instant" });
}

/** @param {"list" | "map"} nextPane */
function selectPane(nextPane) {
  if (nextPane === "map" && state.entry) {
    state = appReducer(state, actions.setEntry(null));
    updateUrl("replace");
    render();
  }
  pane = nextPane;
  renderPane();
  positionWorkspace();
  byId(nextPane === "map" ? "national-map-heading" : "results-heading").focus({ preventScroll: true });
}

function renderWorkspaceView() {
  const compare = state.view === "compare";
  elements.browseTab.setAttribute("aria-selected", String(!compare));
  elements.compareTab.setAttribute("aria-selected", String(compare));
  elements.browseTab.tabIndex = compare ? -1 : 0;
  elements.compareTab.tabIndex = compare ? 0 : -1;
  elements.browseView.hidden = compare;
  elements.compareView.hidden = !compare;
  if (compare && !matrixRendered) {
    renderMatrix(elements.matrix, comparisonModel, moveToResults);
    matrixRendered = true;
  }
}

/** @param {Entry} [entry] */
function syncDetailSurface(entry) {
  elements.browsePanel.hidden = Boolean(entry) && !mobileQuery.matches;
  if (!entry) {
    if (elements.detail.open) elements.detail.close();
    detailModalActive = false;
    return;
  }

  if (mobileQuery.matches) {
    if (!detailModalActive) {
      if (elements.detail.open) elements.detail.close();
      elements.detail.showModal();
      detailModalActive = true;
    }
    return;
  }

  if (detailModalActive && elements.detail.open) elements.detail.close();
  detailModalActive = false;
  if (!elements.detail.open) elements.detail.setAttribute("open", "");
}

function renderFilterControls() {
  const filters = filterDraft || state;
  elements.typeFilter.value = filters.type || "";
  elements.schoolLevel.value = filters.schoolLevel[0] || "";
  elements.reviewState.value = filters.reviewState[0] || "";
  elements.status.value = filters.status[0] || "";
  elements.scope.value = filters.scope[0] || "";
  elements.sort.value = filters.sort || "";
  /** @type {NodeListOf<HTMLElement>} */ (elements.categoryActions.querySelectorAll("[data-category-chip]")).forEach((chip) => {
    chip.setAttribute("aria-pressed", String(chip.dataset.categoryChip === (filters.category[0] || "")));
  });

  elements.filterResult.textContent = `${filterEntries(entries, filters).length}건 결과 보기`;
}

/** @param {Action} action */
function changeDraft(action) {
  if (!filterDraft) return;
  filterDraft = appReducer(filterDraft, action);
  renderFilterControls();
}

function render() {
  const filtered = filterEntries(entries, state);
  elements.region.value = state.region || "";
  elements.search.value = state.query;
  renderFilterControls();

  const selectedIndex = state.entry ? filtered.findIndex((entry) => entry.id === state.entry) : -1;
  const limit = Math.min(filtered.length, Math.max(visibleCount, selectedIndex + 1));
  renderCards(elements.cards, filtered.slice(0, limit), state.entry, state);
  byId("results-heading").textContent = state.region ? `${data.regions.find(region => region.id === state.region)?.name || "지역"} 사례` : "전국 사례";
  elements.count.textContent = `${filtered.length}건`;
  elements.visible.textContent = `${limit}개 표시`;
  elements.live.textContent = `검색 결과 ${filtered.length}건 중 ${limit}개 표시`;
  elements.loadMore.hidden = limit >= filtered.length;
  if (!elements.loadMore.hidden) elements.loadMore.textContent = `사례 ${Math.min(PAGE_SIZE, filtered.length - limit)}개 더 보기`;
  elements.filterCount.textContent = String(sheetFilterCount());
  elements.paneCount.textContent = `${filtered.length}건`;
  /** @type {ChildNode} */ (elements.showList.firstChild).textContent = activeFilterDescriptors().length ? "결과 보기 " : "전체 사례 보기 ";
  renderActiveFilters();
  renderWorkspaceView();
  renderPane();

  const entry = entryById.get(state.entry);
  if (entry && renderedDetailId !== entry.id) {
    renderDetail(elements.detailContent, entry, entry.search_sources);
    elements.detail.scrollTop = 0;
  }
  renderedDetailId = entry?.id || null;
  syncDetailSurface(entry);

  if (landscape) {
    landscape = landscapeModel(filterEntries(entries, { ...state, region: null }), data.regions, { maximum: mapMaximum });
    updateNationalMap(elements.nationalMap, state.region, landscape);
    mapView?.update(state.region, landscape);
    renderMapSelection();
  }
}

/** The case summary of the selected region, if any. */
const selectedSummary = () => state.region ? landscape.byId.get(state.region) : undefined;

function renderMapSelection() {
  const selected = selectedSummary();
  byId("national-map-heading").textContent = selected ? `${selected.name} · ${selected.total}건` : "지역을 선택하세요";
  renderMapReadout(elements.mapReadout, selected);
  renderRegionShortcuts(elements.regionShortcuts, landscape, state.region, selectLandscapeRegion);
}

function resultsHeading({ scroll = true } = {}) {
  const heading = byId("results-heading");
  if (scroll) positionWorkspace();
  elements.browsePanel.scrollTop = 0;
  heading?.focus({ preventScroll: true });
}

function focusDetail() {
  if (!mobileQuery.matches) positionWorkspace();
  byId("detail-heading")?.focus({ preventScroll: true });
}

/** @param {string} id */
function openEntry(id) {
  resultPosition = { top: elements.browsePanel.scrollTop, page: window.scrollY, count: visibleCount, expanded };
  lastEntryTriggerId = id;
  clearTimeout(searchTimer);
  searchTimer = undefined;
  const pendingQuery = elements.search.value;
  if (state.entry !== id || state.query !== pendingQuery) {
    dispatch(actions.hydrate({ ...state, view: "browse", query: pendingQuery, entry: id }));
  }
  focusDetail();
}

/** @param {string | null} entryId */
function restoreEntryFocus(entryId) {
  requestAnimationFrame(() => requestAnimationFrame(() => {
    if (resultPosition) {
      elements.browsePanel.scrollTop = resultPosition.top;
      window.scrollTo({ top: resultPosition.page, behavior: "instant" });
    }
    const card = entryId ? elements.cards.querySelector(`[data-entry-id="${CSS.escape(entryId)}"]`) : null;
    (card || byId("results-heading"))?.focus({ preventScroll: true });
  }));
}

function closeDetail() {
  if (resultPosition) {
    visibleCount = resultPosition.count;
    expanded = resultPosition.expanded;
  }
  const closingEntryId = state.entry || lastEntryTriggerId;
  dispatch(actions.setEntry(null), "replace");
  restoreEntryFocus(closingEntryId);
}

/** @param {{ regionId?: string | null, category?: string | null }} [target] */
function moveToResults({ regionId = null, category = null } = {}) {
  closeFilterPanel({ restoreFocus: false });
  dispatch(actions.hydrate({ view: "browse", region: regionId, category: category ? [category] : [] }));
  resultsHeading();
}

/** @param {string | null} regionId */
function selectLandscapeRegion(regionId) {
  elements.regionPicker.open = elements.mapContext.classList.contains("map-unavailable");
  dispatch(actions.setRegion(regionId));
  resultsHeading();
}

/** @param {string} id */
function openFeaturedEntry(id) {
  resultPosition = null;
  lastEntryTriggerId = id;
  dispatch(actions.hydrate({ ...state, view: "browse", entry: id }));
  focusDetail();
}

/** @param {string} view */
function selectView(view) {
  if (state.view === view) return;
  dispatch(actions.setView(view));
  requestAnimationFrame(() => byId(`${view}-tab`)?.focus({ preventScroll: true }));
}

function openFilterPanel() {
  if (filterModalActive) return;
  if (searchTimer) {
    clearTimeout(searchTimer);
    searchTimer = undefined;
    dispatch(actions.setQuery(elements.search.value), "replace");
  }
  filterDraft = createAppState(state);
  renderFilterControls();
  elements.advancedFilters.open = true;
  elements.filterPanel.showModal();
  filterModalActive = true;
  elements.filterTrigger.setAttribute("aria-expanded", "true");
  elements.filterClose.focus();
}

function closeFilterPanel({ restoreFocus = true } = {}) {
  if (!filterModalActive) return;
  elements.filterPanel.close();
  filterModalActive = false;
  filterDraft = null;
  elements.filterTrigger.setAttribute("aria-expanded", "false");
  renderFilterControls();
  if (restoreFocus) elements.filterTrigger.focus({ preventScroll: true });
}

function syncResponsiveUi() {
  const detailFocused = elements.detail.contains(document.activeElement);
  const mapFocused = elements.mapContext.contains(document.activeElement);
  renderPane();
  syncDetailSurface(entryById.get(state.entry));
  if (state.entry && detailFocused) byId("detail-heading")?.focus({ preventScroll: true });
  else if (mapFocused && elements.explorer.dataset.panel === "expanded") byId("results-heading").focus({ preventScroll: true });
}

/** @param {string} key */
function clearActiveFilter(key) {
  /** @type {Record<string, () => Action>} */
  const actionsByKey = {
    query: () => actions.setQuery(""),
    region: () => actions.setRegion(null),
    type: () => actions.setType(null),
    category: () => actions.setFilter("category", []),
    schoolLevel: () => actions.setFilter("schoolLevel", []),
    reviewState: () => actions.setFilter("reviewState", []),
    status: () => actions.setFilter("status", []),
    scope: () => actions.setFilter("scope", []),
    sort: () => actions.setSort(null),
  };
  const action = actionsByKey[key]?.();
  if (action) dispatch(action, "replace");
}

function bindEvents() {
  elements.region.addEventListener("change", () => selectLandscapeRegion(elements.region.value || null));
  elements.showMap.addEventListener("click", () => selectPane("map"));
  elements.showList.addEventListener("click", () => selectPane("list"));
  elements.expandResults.addEventListener("click", () => {
    // On short screens returning to the map is more useful than a tiny split.
    if (shortQuery.matches) { selectPane("map"); return; }
    expanded = !expanded;
    renderPane();
  });
  elements.resultsSurface.addEventListener("keydown", event => {
    if (event.key !== "Escape" || filterModalActive || detailModalActive) return;
    event.preventDefault();
    if (state.entry) closeDetail();
    else selectPane("map");
  });
  byId("map-reset-region").addEventListener("click", () => selectLandscapeRegion(null));
  elements.clearResults.addEventListener("click", () => dispatch(actions.resetFilters(), "replace"));
  elements.search.addEventListener("input", () => {
    const query = elements.search.value;
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => {
      searchTimer = undefined;
      dispatch(actions.setQuery(query), "replace");
    }, 150);
  });
  elements.typeFilter.addEventListener("change", () => changeDraft(actions.setType(elements.typeFilter.value || null)));
  elements.categoryActions.addEventListener("click", (event) => {
    const value = closest(event, "[data-category-chip]")?.dataset.categoryChip;
    if (!value || !filterDraft) return;
    changeDraft(actions.setFilter("category", filterDraft.category[0] === value ? [] : [value]));
  });
  for (const field of /** @type {const} */ (["schoolLevel", "reviewState", "status", "scope"])) {
    elements[field].addEventListener("change", () => changeDraft(actions.setFilter(field, elements[field].value ? [elements[field].value] : [])));
  }
  elements.sort.addEventListener("change", () => changeDraft(actions.setSort(elements.sort.value || null)));
  elements.reset.addEventListener("click", () => changeDraft(actions.resetFilters()));
  elements.activeFilters.addEventListener("click", (event) => {
    const key = closest(event, "[data-clear-filter]")?.dataset.clearFilter;
    if (key) clearActiveFilter(key);
  });
  elements.loadMore.addEventListener("click", () => {
    visibleCount += PAGE_SIZE;
    render();
  });
  elements.cards.addEventListener("click", (event) => {
    const clear = closest(event, "[data-empty-clear]")?.dataset.emptyClear;
    if (clear) {
      if (clear === "all") dispatch(actions.resetFilters(), "replace");
      else clearActiveFilter(clear);
      resultsHeading();
      return;
    }
    const id = closest(event, "[data-entry-id]")?.dataset.entryId;
    if (id) openEntry(id);
  });
  elements.featuredStories?.addEventListener("click", (event) => {
    const id = closest(event, "[data-feature-entry]")?.dataset.featureEntry;
    if (id) openFeaturedEntry(id);
  });
  elements.back.addEventListener("click", closeDetail);
  elements.detail.addEventListener("cancel", (event) => {
    event.preventDefault();
    closeDetail();
  });
  elements.tabs.addEventListener("click", (event) => {
    const view = closest(event, "[role=tab]")?.dataset.view;
    if (view) selectView(view);
  });
  elements.tabs.addEventListener("keydown", (event) => {
    const order = ["browse", "compare"];
    const current = order.indexOf(state.view);
    let next = null;
    if (["ArrowRight", "ArrowDown"].includes(event.key)) next = order[(current + 1) % order.length];
    if (["ArrowLeft", "ArrowUp"].includes(event.key)) next = order[(current - 1 + order.length) % order.length];
    if (event.key === "Home") next = order[0];
    if (event.key === "End") next = order[order.length - 1];
    if (!next) return;
    event.preventDefault();
    selectView(next);
  });
  elements.filterTrigger.addEventListener("click", openFilterPanel);
  elements.filterClose.addEventListener("click", () => closeFilterPanel());
  byId("filter-panel-cancel").addEventListener("click", () => closeFilterPanel());
  elements.filterResult.addEventListener("click", () => {
    if (!filterDraft) return;
    const applied = { ...filterDraft, entry: null };
    closeFilterPanel({ restoreFocus: false });
    dispatch(actions.hydrate(applied));
    resultsHeading();
  });
  elements.filterPanel.addEventListener("cancel", (event) => {
    event.preventDefault();
    closeFilterPanel();
  });
  elements.filterPanel.addEventListener("click", (event) => {
    const rect = elements.filterPanel.getBoundingClientRect();
    if (event.target === elements.filterPanel && (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom)) closeFilterPanel();
  });
  mobileQuery.addEventListener("change", syncResponsiveUi);
  shortQuery.addEventListener("change", syncResponsiveUi);
  addEventListener("popstate", () => {
    closeFilterPanel({ restoreFocus: false });
    const previousEntry = state.entry;
    clearTimeout(searchTimer);
    searchTimer = undefined;
    state = decodeUrl(location.search, { allowed: allowed(), entries });
    pane = initialPane(state);
    if (previousEntry && !state.entry && resultPosition) expanded = resultPosition.expanded;
    visibleCount = previousEntry && !state.entry && resultPosition ? resultPosition.count : PAGE_SIZE;
    render();
    if (state.entry && state.entry !== previousEntry) {
      focusDetail();
    } else if (previousEntry && !state.entry) {
      restoreEntryFocus(previousEntry);
    }
  });
}

async function initializeNationalMap() {
  try {
    const nationalMapAsset = await loadNationalMap();
    renderNationalMap(elements.nationalMap, nationalMapAsset, landscape, {
      onSelect: selectLandscapeRegion,
      onPreview: (regionId) => renderMapReadout(elements.mapReadout, landscape.byId.get(regionId)),
    });
    elements.nationalMap.addEventListener("pointerleave", () => renderMapReadout(elements.mapReadout, selectedSummary()));
    elements.nationalMap.addEventListener("focusout", (event) => {
      if (!elements.nationalMap.contains(/** @type {Node | null} */ (event.relatedTarget))) renderMapReadout(elements.mapReadout, selectedSummary());
    });
    updateNationalMap(elements.nationalMap, state.region, landscape);
    renderMapSelection();
    void addRelief(nationalMapAsset);
  } catch (error) {
    console.error("National landscape map unavailable:", error);
    elements.mapContext.classList.add("map-unavailable");
    byId("map-error").hidden = false;
    elements.regionPicker.open = true;
    elements.mapLegend.hidden = true;
    renderMapReadout(elements.mapReadout, null);
  }
}

/** Terrain is an addition: nothing of it is requested before the flat map works, and the flat map never waits for it. @param {NationalMap} map */
async function addRelief(map) {
  try {
    const { createMapView } = await import("./map-view.js");
    mapView = createMapView(elements.nationalMap, map);
    mapView.update(state.region, landscape);
  } catch (error) {
    console.warn("Relief map unavailable:", error);
  }
}

async function start() {
  try {
    data = caseSite(validatePublicData(await loadPublicData()));
    renderDataUpdatedAt(data.meta.data_updated_at);
    const regionIndex = new Map(data.regions.map((region) => [region.id, region]));
    const sourceIndex = new Map(data.sources.map((source) => [source.id, source]));
    entries = data.entries.map((entry) => {
      // validatePublicData has already proved that every reference resolves.
      const region = /** @type {Region} */ (regionIndex.get(entry.region_id));
      const entrySources = entry.source_ids.map((id) => /** @type {Source} */ (sourceIndex.get(id)));
      return { ...entry, region_name: region.name, source_kind: entrySources[0].kind, search_sources: entrySources };
    });
    entryById = new Map(entries.map((entry) => [entry.id, entry]));
    landscape = landscapeModel(entries, data.regions);
    mapMaximum = landscape.maximum;
    renderMapLegend(elements.mapLegend, landscape);
    comparisonModel = matrixModel(data.entries, data.regions);

    renderStatRibbon(elements.statRibbon, data);
    renderEditorial(elements.editorialInsights, elements.featuredStories, editorialModel(data));
    elements.categoryActions.replaceChildren(...comparisonModel.categories.map((category) => {
      const chip = document.createElement("button");
      chip.type = "button";
      chip.dataset.categoryChip = category;
      chip.setAttribute("aria-pressed", "false");
      chip.textContent = category;
      return chip;
    }));
    populateSelect(elements.region, data.regions.map((region) => ({ value: region.id, label: region.name })));
    populateSelect(elements.schoolLevel, optionValues("schoolLevel").map((value) => ({ value, label: value })));
    populateSelect(elements.reviewState, Object.entries(REVIEW_LABELS).map(([value,label]) => ({value,label})));
    populateSelect(elements.status, optionValues("status").map((value) => ({ value, label: OPERATIONAL_STATUS_LABELS[value] })));

    state = decodeUrl(location.search, { allowed: allowed(), entries });
    // Text typed before the data arrived is a search, not something to clear.
    if (elements.search.value) state = appReducer(state, actions.setQuery(elements.search.value));
    pane = initialPane(state);
    if (encodeUrl(state, { allowed: allowed(), entries }) !== location.search) updateUrl("replace");
    bindEvents();
    syncResponsiveUi();
    render();
    void initializeNationalMap();
    if (state.entry) focusDetail();
  } catch (error) {
    reportStartError(error);
  }
}

populateStaticSelects();
start();
