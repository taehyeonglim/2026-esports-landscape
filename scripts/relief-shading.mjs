// The colour rule of the terrain shader (src/relief-gl.js) in JavaScript, for building and checking the shade image.
import { SHADE } from "../src/relief.js";

/** The six count colours of the map, from no cases to the top step, as sRGB values from 0 to 1. */
export function mapColours(css) {
  return ["empty", 1, 2, 3, 4, 5].map((step) => {
    const [, hex] = css.match(new RegExp(`--map-${step}:\\s*#([0-9a-f]{6})`, "i"));
    return [0, 2, 4].map((at) => parseInt(hex.slice(at, at + 2), 16) / 255);
  });
}

/** CIE L*: from 0 for black to 100 for white, in steps that look equally large. */
export function lightness(colour) {
  const [r, g, b] = colour.map((value) => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
  const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return luminance > 0.008856 ? 116 * Math.cbrt(luminance) - 16 : 903.3 * luminance;
}

/** A count colour under a shade from -1, the deepest shadow, to 1, the brightest slope. */
export function shadeColour([r, g, b], shade) {
  const t = Math.min(1, Math.max(0, (0.2126 * r + 0.7152 * g + 0.0722 * b - SHADE.from) / (SHADE.to - SHADE.from)));
  const side = shade > 0 ? 0 : 1;
  const strength = SHADE.low[side] + (SHADE.high[side] - SHADE.low[side]) * t * t * (3 - 2 * t);
  return [r, g, b].map((value) => Math.min(1, value * (1 + shade * strength)));
}
