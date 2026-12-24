/** @import { Landscape, MapCondition, NationalMap } from "./types.js" */
import { LEAN, createMotion, evenly, introduction } from "./relief-motion.js";
import { INLAND, viewMatrix } from "./relief.js";

// Lays the relief map under the SVG map. The SVG keeps its labels, clicks, keyboard use and names for assistive
// technology in both views; the relief only replaces its colours. Whatever goes wrong here, the flat map remains.

/** Remembers a visitor's own choice, "relief" or "flat". The address stays the same, so shared links do too. */
const CHOICE = "map-view";
/** Remembers, until the tab closes, that the introduction has been shown. */
const INTRODUCED = "map-introduced";
/** Longest frame, in milliseconds, that still moves smoothly enough. */
const SLOW_FRAME = 24;
/** Milliseconds that each kind of movement takes. */
const TIMES = Object.freeze({ introduction: 1500, rise: 500, light: 350, lean: 250 });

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

/** Whether a visit deserves the introduction: once per tab, on the plain home page, while the visitor still only looks. */
function introduces() {
  if (document.hidden || location.search || location.hash || scrollY > 0 || navigator.userActivation?.hasBeenActive) return false;
  try {
    if (sessionStorage.getItem(INTRODUCED)) return false;
    sessionStorage.setItem(INTRODUCED, "yes");
  } catch { /* Without storage every visit is the first. */ }
  return true;
}

/** @param {SVGSVGElement} svg the drawn flat map @param {NationalMap} map */
export function createMapView(svg, map) {
  const stage = /** @type {HTMLElement} */ (svg.parentElement);
  const [toggle, failure] = ["map-view-toggle", "relief-error"].map((id) => /** @type {HTMLElement} */ (document.getElementById(id)));
  const forcedColours = matchMedia("(forced-colors: active)");
  const moreContrast = matchMedia("(prefers-contrast: more)");
  const stillness = matchMedia("(prefers-reduced-motion: reduce)");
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
  let switched = false;
  let repaint = true;
  let requested = false;
  /** Most canvas pixels per CSS pixel. */
  let sharpness = 2;
  try { choice = localStorage.getItem(CHOICE); } catch { /* Storage can be blocked; the default then applies. */ }

  const motion = createMotion();
  /** @param {string} name @param {number} target @param {number} time @param {(share: number) => number} [pace] */
  const move = (name, target, time, pace) => motion.move(name, target, performance.now(), stillness.matches ? 0 : time, pace);

  /** @param {boolean} asRelief */
  function show(asRelief) {
    shown = asRelief;
    if (asRelief) stage.dataset.mapMode = "relief";
    else delete stage.dataset.mapMode;
    // The button raises and lowers the terrain. A map that the visitor did not switch is simply there.
    move("rise", Number(asRelief), switched ? TIMES.rise : 0);
    const focused = document.activeElement === toggle;
    toggle.hidden = !available || forcedColours.matches;
    toggle.textContent = asRelief ? "평면 지도로 보기" : "입체 지도로 보기";
    failure.hidden = available || choice !== "relief";
    // The explanation takes the place of a button that no longer works, and its focus.
    if (focused) failure.focus();
  }

  /** Brings the page in line with the current conditions. */
  function refresh() {
    const mode = mapMode({ available, forcedColours: forcedColours.matches, choice, saveData, moreContrast: moreContrast.matches, slow });
    if (mode === "flat") show(false);
    // While its place is hidden the map needs no terrain. The resize observer calls again when it appears.
    if (!stage.clientWidth || !stage.clientHeight) return;
    if (mode === "relief" && !relief) return void load();
    if (!relief) return;
    if (mode === "relief" && !shown && !appear(relief)) return refresh();
    // After the button has brought back the flat map, the terrain still sinks out of sight.
    if (shown || motion.moving(performance.now())) draw(relief);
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

  /** Lets the relief take over from the flat map, unless its first frames show no land or are too slow. @param {ReturnType<typeof import("./relief-gl.js").createRelief>} relief */
  function appear(relief) {
    const frame = () => {
      const start = performance.now();
      const view = draw(relief);
      return relief.showsLand(view, INLAND) ? performance.now() - start : NaN;
    };
    if (Number.isNaN(frame())) {
      fail(new Error("The first frame shows no land."));
      return false;
    }
    if (choice !== "relief" && Math.min(frame(), frame(), frame()) > SLOW_FRAME) {
      if (Math.min(devicePixelRatio, sharpness) > 1) sharpness = 1;
      else slow = true;
      return false;
    }
    if (!switched && !stillness.matches && introduces()) introduce();
    else move("introduction", 1, 0);
    show(true);
    return true;
  }

  /** Plays the introduction until it is over or the visitor does anything. */
  function introduce() {
    move("introduction", 1, TIMES.introduction, evenly);
    const inputs = ["pointerdown", "keydown", "wheel"];
    /** @param {Event} event */
    const ignore = (event) => event.stopPropagation();
    /** @param {Event} event */
    const end = ({ type }) => {
      for (const input of inputs) removeEventListener(input, end, true);
      if (motion.value("introduction", performance.now()) === 1) return;
      motion.settle();
      requestDraw();
      if (type !== "pointerdown") return;
      // The land was still elsewhere, so the click that follows does not mean the region that happens to be there.
      svg.addEventListener("click", ignore, { capture: true, once: true });
      setTimeout(() => svg.removeEventListener("click", ignore, true), 600);
    };
    for (const type of inputs) addEventListener(type, end, true);
  }

  /** Draws the current moment and returns its view matrix. @param {ReturnType<typeof import("./relief-gl.js").createRelief>} relief */
  function draw(relief) {
    const now = performance.now();
    const [width, height] = [stage.clientWidth, stage.clientHeight];
    const pixels = Math.min(devicePixelRatio, sharpness);
    const [across, down] = [Math.round(width * pixels), Math.round(height * pixels)];
    if (canvas.width !== across || canvas.height !== down) Object.assign(canvas, { width: across, height: down });
    if (repaint) relief.paint(densities);
    repaint = false;
    const { rise, swoop } = introduction(motion.value("introduction", now));
    // Names keep their places, so they step back while the land is away from them.
    stage.toggleAttribute("data-introduction", swoop > 0.1);
    const view = viewMatrix(svg.viewBox.baseVal, width, height, {
      rise: rise * motion.value("rise", now), swoop, lean: [motion.value("lean across", now), motion.value("lean down", now)],
    });
    relief.draw(view, map.regions.flatMap(({ id }) => [
      { region: id, kind: "pointed", level: motion.value(`pointed ${id}`, now) },
      { region: id, kind: "chosen", level: motion.value(`chosen ${id}`, now) },
    ]));
    if (motion.moving(now)) requestDraw();
    return view;
  }

  function requestDraw() {
    if (requested) return;
    requested = true;
    requestAnimationFrame(() => {
      requested = false;
      refresh();
    });
  }

  /** Sends the light on every outline towards the current choice and pointer. */
  function light() {
    const time = shown ? TIMES.light : 0;
    for (const { id } of map.regions) {
      move(`chosen ${id}`, Number(id === selected), time);
      move(`pointed ${id}`, Number(id === hovered && id !== selected), time);
    }
    if (shown) requestDraw();
  }
  /** Tips the view towards one side, as if the visitor moved their head. @param {number} across @param {number} down both from -1 to 1 */
  function lean(across, down) {
    const [x, y] = stillness.matches ? [0, 0] : [-across * LEAN[0], down * LEAN[1]];
    const changes = [move("lean across", x, TIMES.lean), move("lean down", y, TIMES.lean)];
    if (shown && changes.includes(true)) requestDraw();
  }

  toggle.addEventListener("click", () => {
    switched = true;
    choice = shown ? "flat" : "relief";
    try { localStorage.setItem(CHOICE, choice); } catch { /* The choice then lasts for this visit. */ }
    refresh();
  });
  /** @param {string | null} region */
  const hover = (region) => {
    if (region === hovered) return;
    hovered = region;
    light();
  };
  svg.addEventListener("pointerover", ({ target }) => {
    // Names lie over their regions and stand for them.
    const place = /** @type {SVGElement | null} */ (/** @type {Element} */ (target).closest(".national-region, .map-label-target"));
    hover(place?.dataset.region ?? place?.dataset.regionLabelTarget ?? place?.dataset.placeRegion ?? null);
  });
  svg.addEventListener("pointerleave", () => hover(null));
  stage.addEventListener("pointermove", ({ pointerType, clientX, clientY }) => {
    if (pointerType !== "mouse") return;
    const { left, top, width, height } = stage.getBoundingClientRect();
    lean(2 * (clientX - left) / width - 1, 2 * (clientY - top) / height - 1);
  });
  stage.addEventListener("pointerleave", () => lean(0, 0));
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
      light();
    },
  };
}
