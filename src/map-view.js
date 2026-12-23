/** @import { Landscape, MapCondition, NationalMap } from "./types.js" */
import { INLAND, viewMatrix } from "./relief.js";

// Lays the relief map under the SVG map. The SVG keeps its labels, clicks, keyboard use and names for assistive
// technology in both views; the relief only replaces its colours. Whatever goes wrong here, the flat map remains.

/** Remembers a visitor's own choice, "relief" or "flat". The address stays the same, so shared links do too. */
const CHOICE = "map-view";
/** Longest frame, in milliseconds, that still moves smoothly enough. */
const SLOW_FRAME = 24;

/** The one place that decides which map is shown. @param {MapCondition} condition @returns {"relief" | "flat"} */
export function mapMode({ available, forcedColours, choice, saveData, moreContrast, slow }) {
  if (!available || forcedColours) return "flat";
  if (choice === "relief" || choice === "flat") return choice;
  return saveData || moreContrast || slow ? "flat" : "relief";
}

/** @param {string} name @returns {Promise<HTMLImageElement>} */
async function terrainImage(name) {
  const image = new Image();
  image.src = new URL(`../assets/national-relief-${name}.v1.png`, import.meta.url).href;
  await image.decode();
  return image;
}

/** @param {SVGSVGElement} svg the drawn flat map @param {NationalMap} map */
export function createMapView(svg, map) {
  const stage = /** @type {HTMLElement} */ (svg.parentElement);
  const [toggle, note, failure] = ["map-view-toggle", "relief-note", "relief-error"].map((id) => /** @type {HTMLElement} */ (document.getElementById(id)));
  const forcedColours = matchMedia("(forced-colors: active)");
  const moreContrast = matchMedia("(prefers-contrast: more)");
  const saveData = Boolean(/** @type {{ connection?: { saveData?: boolean } }} */ (navigator).connection?.saveData);
  const canvas = document.createElement("canvas");
  canvas.className = "relief-canvas";
  canvas.setAttribute("aria-hidden", "true");
  stage.insertBefore(canvas, svg);

  /** @type {WebGL2RenderingContext | null} */
  let gl = null;
  /** @type {ReturnType<typeof import("./relief-gl.js").createRelief> | null} */
  let relief = null;
  /** @type {string | null} */
  let choice = null;
  /** @type {string | null} */
  let selected = null;
  /** @type {string | null} */
  let hovered = null;
  /** @type {Map<string, number>} */
  let densities = new Map();
  let available = "WebGL2RenderingContext" in window;
  let loading = false;
  let slow = false;
  let shown = false;
  let repaint = true;
  let requested = false;
  /** Most canvas pixels per CSS pixel. */
  let sharpness = 2;
  try { choice = localStorage.getItem(CHOICE); } catch { /* Storage can be blocked; the default then applies. */ }

  /** @param {boolean} asRelief */
  function show(asRelief) {
    shown = asRelief;
    if (asRelief) stage.dataset.mapMode = "relief";
    else delete stage.dataset.mapMode;
    note.hidden = !asRelief;
    toggle.hidden = !available || forcedColours.matches;
    toggle.textContent = asRelief ? "평면 지도로 보기" : "입체 지도로 보기";
    failure.hidden = available || choice !== "relief";
  }

  /** Brings the page in line with the current conditions. */
  function refresh() {
    if (mapMode({ available, forcedColours: forcedColours.matches, choice, saveData, moreContrast: moreContrast.matches, slow }) === "flat") return show(false);
    // While its place is hidden the map needs no terrain. The resize observer calls again when it appears.
    if (!stage.clientWidth || !stage.clientHeight) return;
    if (relief) draw(relief);
    else void load();
  }

  async function load() {
    if (loading) return;
    loading = true;
    try {
      // Unless relief was asked for, a browser that would draw it without a graphics processor declines here.
      gl ??= canvas.getContext("webgl2", { powerPreference: "low-power", failIfMajorPerformanceCaveat: choice !== "relief" });
      if (gl) {
        const [{ createRelief }, height, shade] = await Promise.all([import("./relief-gl.js"), terrainImage("height"), terrainImage("shade")]);
        const styles = getComputedStyle(document.documentElement);
        const [cyan, lime, ink, ...palette] = ["--cyan", "--lime", "--ink", "--map-empty", "--map-1", "--map-2", "--map-3", "--map-4", "--map-5"].map((token) => styles.getPropertyValue(token).trim());
        relief = createRelief(gl, { map, height, shade, palette, cyan, lime, ink });
        repaint = true;
      } else if (choice === "relief") throw new Error("WebGL2 is not available.");
      else slow = true;
    } catch (error) {
      fail(error);
    } finally {
      loading = false;
    }
    refresh();
  }

  /** @param {unknown} error */
  function fail(error) {
    available = false;
    relief = null;
    // A lost context makes every call fail, and the browser may still restore it.
    if (!gl?.isContextLost()) console.warn("Relief map unavailable:", error);
  }

  /** @param {ReturnType<typeof import("./relief-gl.js").createRelief>} relief */
  function draw(relief) {
    const [width, height] = [stage.clientWidth, stage.clientHeight];
    const pixels = Math.min(devicePixelRatio, sharpness);
    const [across, down] = [Math.round(width * pixels), Math.round(height * pixels)];
    if (canvas.width !== across || canvas.height !== down) Object.assign(canvas, { width: across, height: down });
    if (repaint) relief.paint(densities);
    repaint = false;
    const view = viewMatrix(svg.viewBox.baseVal, width, height);
    const frame = () => {
      const start = performance.now();
      relief.draw(view, { selected, hovered });
      return relief.showsLand(view, INLAND) ? performance.now() - start : NaN;
    };
    if (shown) return void relief.draw(view, { selected, hovered });

    // The flat map gives way only to a frame that shows land.
    if (Number.isNaN(frame())) {
      fail(new Error("The first frame shows no land."));
      return refresh();
    }
    if (choice !== "relief" && Math.min(frame(), frame(), frame()) > SLOW_FRAME) {
      if (pixels > 1) sharpness = 1;
      else slow = true;
      return refresh();
    }
    show(true);
  }

  function requestDraw() {
    if (!shown || requested) return;
    requested = true;
    requestAnimationFrame(() => {
      requested = false;
      refresh();
    });
  }

  toggle.addEventListener("click", () => {
    choice = shown ? "flat" : "relief";
    try { localStorage.setItem(CHOICE, choice); } catch { /* The choice then lasts for this visit. */ }
    refresh();
  });
  /** @param {string | null} region */
  const hover = (region) => {
    if (region === hovered) return;
    hovered = region;
    requestDraw();
  };
  svg.addEventListener("pointerover", ({ target }) => {
    // Names lie over their regions and stand for them.
    const place = /** @type {SVGElement | null} */ (/** @type {Element} */ (target).closest(".national-region, .map-label-target"));
    hover(place?.dataset.region ?? place?.dataset.regionLabelTarget ?? place?.dataset.placeRegion ?? null);
  });
  svg.addEventListener("pointerleave", () => hover(null));
  canvas.addEventListener("webglcontextlost", (event) => {
    // Without this the browser never restores the context.
    event.preventDefault();
    available = false;
    relief = null;
    refresh();
  });
  canvas.addEventListener("webglcontextrestored", () => {
    available = true;
    refresh();
  });
  forcedColours.addEventListener("change", refresh);
  moreContrast.addEventListener("change", refresh);
  // Also reports the size once at the start.
  new ResizeObserver(refresh).observe(stage);

  return {
    /** @param {string | null} region the chosen region @param {Landscape} landscape */
    update(region, landscape) {
      selected = region;
      for (const { id, density } of landscape.regions) {
        repaint ||= densities.get(id) !== density;
        densities.set(id, density);
      }
      requestDraw();
    },
  };
}
