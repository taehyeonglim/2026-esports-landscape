/** @import { AppState, MultiField } from "./types.js" */

const MULTI_FIELDS = /** @type {MultiField[]} */ (["category", "schoolLevel", "theme", "scope", "status", "reviewState"]);

/**
 * Presentation state is intentionally absent from the public URL contract.
 * @param {AppState} state @returns {"list" | "map"}
 */
export function initialPane(state) {
  return state.entry || state.region || state.type || state.query || state.sort
    || MULTI_FIELDS.some(key => state[key]?.length)
    ? "list" : "map";
}

/**
 * Sheet expansion is local presentation state, independent of filters and URLs.
 * @param {"list" | "map"} pane
 */
export function panelMode(pane, { compact = false, expanded = false, shortViewport = false } = {}) {
  if (pane === "map") return "closed";
  return compact && (expanded || shortViewport) ? "expanded" : "list";
}
