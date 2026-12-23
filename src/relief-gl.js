/** @import { MapEdge, NationalMap } from "./types.js" */
import { CLIFF, LIFT, RELIEF_AREA, SEA_AREA, SHADE, landCells, mapEdges, outlineEdges, seaLight } from "./relief.js";

// Draws the relief map with WebGL2. src/map-view.js decides whether and when.

/** Texture units, the same for every program. */
const UNITS = Object.freeze({ u_height: 0, u_shade: 1, u_paint: 2, u_lines: 3, u_seaLight: 4 });
/** Texels per map unit of the two sheets painted here: region colours, and light along coasts and borders. */
const SHEET_DETAIL = 2;
/** Terrain cells per map unit. */
const MESH_DETAIL = 0.4;
/** Light that stands on an outline: its height above the ground, in map units, and its strength. */
const LIGHTS = Object.freeze({ chosen: { height: 24, strength: 1 }, pointed: { height: 6, strength: 0.75 } });

/** Numbers as shader constants. Fewer digits would shift the images across the map. @param {number[]} values */
const glsl = (...values) => values.map((value) => value.toPrecision(9)).join(", ");
/** @param {{ left: number, top: number, width: number, height: number }} area */
const sheetOf = ({ left, top, width, height }) => `vec4(${glsl(left, top, 1 / width, 1 / height)})`;
/** @param {string} hex */
const rgb = (hex) => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16) / 255);

const HEADER = `#version 300 es
precision highp float;
uniform mat4 u_view;
uniform sampler2D u_height, u_shade, u_paint, u_lines, u_seaLight;
uniform vec3 u_cyan;
const vec4 AREA = ${sheetOf(RELIEF_AREA)}, SEA = ${sheetOf(SEA_AREA)};
const float LIFT = ${glsl(LIFT)}, CLIFF = ${glsl(CLIFF)};
vec2 on(vec4 area, vec2 map) { return (map - area.xy) * area.zw; }
`;
const GROUND = `float ground(vec2 map) { float root = texture(u_height, on(AREA, map)).r; return root * root * LIFT; }
`;

const TERRAIN_VERTEX = `${GROUND}layout(location = 0) in vec2 a_map;
out vec2 v_map;
void main() {
  v_map = a_map;
  gl_Position = u_view * vec4(a_map, ground(a_map), 1.);
}`;
// The shading rule is repeated in scripts/relief-shading.mjs, which builds and checks the shade image.
const TERRAIN_FRAGMENT = `in vec2 v_map;
out vec4 o_colour;
void main() {
  vec2 sheet = on(AREA, v_map);
  vec4 paint = texture(u_paint, sheet);
  float land = clamp((paint.a - .5) / max(fwidth(paint.a), .0001) + .5, 0., 1.);
  if (land == 0.) discard;
  vec3 colour = paint.rgb / paint.a;
  float shade = clamp((texture(u_shade, sheet).r * 255. - 128.) / 127., -1., 1.);
  vec2 strength = mix(vec2(${glsl(...SHADE.low)}), vec2(${glsl(...SHADE.high)}), smoothstep(${glsl(SHADE.from, SHADE.to)}, dot(colour, vec3(.2126, .7152, .0722))));
  colour *= 1. + shade * (shade > 0. ? strength.x : strength.y);
  vec2 light = texture(u_lines, sheet).rg;
  colour += u_cyan * (light.r * .9 + light.g * .4);
  o_colour = vec4(min(colour, 1.), 1.) * land;
}`;

// A wall follows an outline: cliffs reach down to the water, and a curtain of light rises u_rise above the ground.
// Each corner has a map position, 0 at the outline or 1 at the far edge, and the share of the full height to cover.
const WALL_VERTEX = `${GROUND}layout(location = 0) in vec4 a_wall;
uniform float u_rise;
out vec2 v_map;
out float v_away;
void main() {
  v_map = a_wall.xy;
  v_away = a_wall.z;
  float edge = ground(a_wall.xy);
  gl_Position = u_view * vec4(a_wall.xy, mix(edge, u_rise > 0. ? edge + u_rise : -CLIFF, a_wall.z * a_wall.w), 1.);
  if (u_rise > 0.) gl_Position.z -= .003;
}`;
const CLIFF_FRAGMENT = `in vec2 v_map;
in float v_away;
out vec4 o_colour;
float noise(float at) { return fract(sin(at * 127.1) * 43758.5453); }
void main() {
  float at = v_map.x * 1.35 + v_map.y * .4;
  float streak = mix(noise(floor(at)), noise(floor(at) + 1.), smoothstep(0., 1., fract(at)));
  vec3 colour = vec3(.012, .035, .06) + u_cyan * (exp(-v_away * 9.) * .9 + exp(-v_away * 2.4) * (.1 + .4 * streak));
  o_colour = vec4(colour, 1.) * (1. - smoothstep(.7, 1., v_away));
}`;
const CURTAIN_FRAGMENT = `in vec2 v_map;
in float v_away;
uniform float u_rise, u_strength;
uniform vec3 u_light;
out vec4 o_colour;
void main() {
  float glow = (pow(1. - v_away, 2.4) * .55 + exp(-v_away * u_rise * .9) * .45) * u_strength;
  o_colour = vec4(u_light, .85) * glow;
}`;

const SEA_VERTEX = `layout(location = 0) in vec2 a_map;
out vec2 v_map;
void main() {
  v_map = a_map;
  gl_Position = u_view * vec4(a_map, -CLIFF, 1.);
}`;
const SEA_FRAGMENT = `in vec2 v_map;
uniform vec3 u_globe;
uniform vec2 u_size;
out vec4 o_colour;
void main() {
  vec2 degrees = (v_map - u_globe.xy) / u_globe.z;
  vec2 away = abs(fract(degrees - .5) - .5) / fwidth(degrees);
  float grid = max(0., 1. - min(away.x, away.y)) * .16 + max(0., 1. - length(away) / 3.) * .3;
  vec2 stage = gl_FragCoord.xy / u_size;
  vec2 edge = smoothstep(vec2(0.), vec2(.08), min(stage, 1. - stage));
  // While the camera is down, the far edges of this sea come into view.
  vec2 near = smoothstep(vec2(-1500., -900.), vec2(-1200., -600.), v_map);
  float light = min(grid + texture(u_seaLight, on(SEA, v_map)).r, .9) * edge.x * edge.y * near.x * near.y;
  o_colour = vec4(u_cyan, 1.) * light;
}`;

/**
 * @param {WebGL2RenderingContext} gl
 * @param {{ map: NationalMap, height: TexImageSource, shade: TexImageSource, palette: string[], cyan: string, lime: string, ink: string }} scene
 */
export function createRelief(gl, { map, height, shade, palette, cyan, lime, ink }) {
  const { canvas } = gl;
  const { projection } = map;
  const { coast, borders } = mapEdges(map.regions);
  const shapes = map.regions.map(({ id, path }) => ({ id, path: new Path2D(path) }));

  /** @param {string} vertex @param {string} fragment */
  const program = (vertex, fragment) => {
    const handle = gl.createProgram();
    for (const [type, source] of /** @type {[number, string][]} */ ([[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]])) {
      const shader = /** @type {WebGLShader} */ (gl.createShader(type));
      gl.shaderSource(shader, HEADER + source);
      gl.compileShader(shader);
      gl.attachShader(handle, shader);
    }
    gl.linkProgram(handle);
    if (!gl.getProgramParameter(handle, gl.LINK_STATUS)) {
      const logs = gl.getAttachedShaders(handle)?.map((shader) => gl.getShaderInfoLog(shader)) ?? [];
      throw new Error(`Relief shaders did not link: ${[gl.getProgramInfoLog(handle), ...logs].join(" ")}`);
    }
    gl.useProgram(handle);
    /** @param {string} name */
    const uniform = (name) => gl.getUniformLocation(handle, name);
    for (const [name, unit] of Object.entries(UNITS)) gl.uniform1i(uniform(name), unit);
    gl.uniform3fv(uniform("u_cyan"), rgb(cyan));
    const view = uniform("u_view");
    return {
      uniform,
      /** @param {Float32Array} matrix */
      use(matrix) {
        gl.useProgram(handle);
        gl.uniformMatrix4fv(view, false, matrix);
      },
    };
  };

  /** Fills the texture of one unit. @param {number} unit @param {() => void} upload @param {boolean} [detailed] keep smaller copies, for views that shrink it */
  const fillTexture = (unit, upload, detailed = true) => {
    gl.activeTexture(gl.TEXTURE0 + unit);
    upload();
    if (detailed) gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, detailed ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  };
  /** A transparent 2D canvas over RELIEF_AREA that takes map units. */
  const createSheet = () => {
    const sheet = document.createElement("canvas");
    sheet.width = RELIEF_AREA.width * SHEET_DETAIL;
    sheet.height = RELIEF_AREA.height * SHEET_DETAIL;
    const context = /** @type {CanvasRenderingContext2D} */ (sheet.getContext("2d"));
    context.scale(SHEET_DETAIL, SHEET_DETAIL);
    context.translate(-RELIEF_AREA.left, -RELIEF_AREA.top);
    context.lineJoin = "round";
    context.lineCap = "round";
    return context;
  };

  /** @param {number[]} vertices @param {number} size numbers per vertex @param {number[]} triangles */
  const createMesh = (vertices, size, triangles) => {
    const mesh = gl.createVertexArray();
    gl.bindVertexArray(mesh);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(vertices), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, size, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(triangles), gl.STATIC_DRAW);
    /** @param {number} [from] @param {number} [to] */
    return (from = 0, to = triangles.length) => {
      gl.bindVertexArray(mesh);
      if (to > from) gl.drawElements(gl.TRIANGLES, to - from, gl.UNSIGNED_INT, from * 4);
    };
  };
  /** @param {MapEdge[]} edges @param {(area: number) => number} [share] */
  const createWall = (edges, share = () => 1) => createMesh(
    edges.flatMap(({ ax, ay, bx, by, area }) => [ax, ay, 0, 1, bx, by, 0, 1, ax, ay, 1, share(area), bx, by, 1, share(area)]), 4,
    edges.flatMap((_, index) => [0, 1, 2, 1, 3, 2].map((corner) => index * 4 + corner)),
  );
  const createTerrain = () => {
    const cells = landCells(map.regions, MESH_DETAIL);
    const columns = RELIEF_AREA.width * MESH_DETAIL;
    /** @type {Map<number, number>} */
    const corners = new Map();
    /** @type {number[]} */
    const vertices = [];
    /** @param {number} column @param {number} row */
    const corner = (column, row) => {
      const key = row * (columns + 1) + column;
      let vertex = corners.get(key);
      if (vertex === undefined) {
        vertex = corners.size;
        corners.set(key, vertex);
        vertices.push(RELIEF_AREA.left + column / MESH_DETAIL, RELIEF_AREA.top + row / MESH_DETAIL);
      }
      return vertex;
    };
    /** @type {number[]} */
    const triangles = [];
    cells.forEach((land, cell) => {
      if (!land) return;
      const [column, row] = [cell % columns, Math.floor(cell / columns)];
      const [a, b, c, d] = [corner(column, row), corner(column + 1, row), corner(column, row + 1), corner(column + 1, row + 1)];
      triangles.push(a, b, c, b, d, c);
    });
    return createMesh(vertices, 2, triangles);
  };

  const terrain = program(TERRAIN_VERTEX, TERRAIN_FRAGMENT);
  const cliff = program(WALL_VERTEX, CLIFF_FRAGMENT);
  const curtain = program(WALL_VERTEX, CURTAIN_FRAGMENT);
  const sea = program(SEA_VERTEX, SEA_FRAGMENT);
  // A crossing of the graticule, and map units per degree.
  gl.uniform3f(sea.uniform("u_globe"), projection.offsetX + (127 - projection.minX) * projection.scale, projection.offsetY + (projection.maxY - 37) * projection.scale, projection.scale);

  for (const unit of Object.values(UNITS)) {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  }
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
  fillTexture(UNITS.u_height, () => gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, height), false);
  fillTexture(UNITS.u_shade, () => gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, shade));
  const glow = seaLight(map.regions);
  fillTexture(UNITS.u_seaLight, () => gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, glow.columns, glow.rows, 0, gl.RED, gl.UNSIGNED_BYTE, glow.light), false);
  fillTexture(UNITS.u_lines, () => {
    const lines = createSheet();
    // On an opaque ground faint light arrives faint in every browser. WebKit ignores a request for a canvas without alpha.
    lines.fillRect(RELIEF_AREA.left, RELIEF_AREA.top, RELIEF_AREA.width, RELIEF_AREA.height);
    lines.globalCompositeOperation = "lighter";
    /** @param {MapEdge[]} edges @param {string} channel @param {number[][]} strokes width and strength */
    const trace = (edges, channel, strokes) => {
      lines.beginPath();
      for (const { ax, ay, bx, by } of edges) {
        lines.moveTo(ax, ay);
        lines.lineTo(bx, by);
      }
      for (const [width, strength] of strokes) {
        lines.lineWidth = width;
        lines.strokeStyle = `rgb(${channel} / ${strength})`;
        lines.stroke();
      }
    };
    trace(coast, "255 0 0", [[1.1, 0.95], [2.6, 0.26], [5, 0.1], [8, 0.05]]);
    trace(borders, "0 255 0", [[0.8, 0.8], [2.2, 0.2], [4.5, 0.08]]);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG8, gl.RG, gl.UNSIGNED_BYTE, lines.canvas);
  });
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);

  const drawTerrain = createTerrain();
  // Under a tiny island a full cliff would look like a pillar.
  const drawCliffs = createWall(coast, (area) => Math.min(1, 0.3 + Math.sqrt(area) / 18));
  // Far enough to fill the stage around the map.
  const drawSea = createMesh([-1500, -900, 2300, -900, -1500, 1900, 2300, 1900], 2, [0, 1, 2, 1, 3, 2]);
  const curtains = new Map(map.regions.map((region) => {
    // An outline runs westwards where its region lies in front of it, to the south. Those walls stand behind the region.
    const [behind, front] = [true, false].map((west) => outlineEdges(region).filter(({ ax, bx }) => bx < ax === west));
    return [region.id, { drawWall: createWall([...behind, ...front]), behind: behind.length * 6 }];
  }));
  const paint = createSheet();
  const lightColours = { chosen: rgb(lime), pointed: rgb(ink) };

  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.depthFunc(gl.LEQUAL);

  return {
    /** Colours the regions. @param {Map<string, number>} densities step on the count scale of each region */
    paint(densities) {
      paint.clearRect(RELIEF_AREA.left, RELIEF_AREA.top, RELIEF_AREA.width, RELIEF_AREA.height);
      paint.lineWidth = 0.9;
      for (const { id, path } of shapes) {
        paint.fillStyle = paint.strokeStyle = palette[densities.get(id) ?? 0];
        paint.fill(path);
        // Closes the hairline gaps between neighbours.
        paint.stroke(path);
      }
      fillTexture(UNITS.u_paint, () => gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, paint.canvas));
    },

    /**
     * @param {Float32Array} view matrix from viewMatrix()
     * @param {{ region: string, kind: string, level: number }[]} [lights] kinds from LIGHTS, each at a level from 0 to 1
     */
    draw(view, lights = []) {
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.disable(gl.DEPTH_TEST);
      sea.use(view);
      gl.uniform2f(sea.uniform("u_size"), canvas.width, canvas.height);
      drawSea();
      gl.enable(gl.DEPTH_TEST);
      cliff.use(view);
      drawCliffs();
      terrain.use(view);
      drawTerrain();

      gl.depthMask(false);
      curtain.use(view);
      for (const { region, kind, level } of lights) {
        const wall = curtains.get(region);
        if (!wall || !level) continue;
        const { height, strength } = LIGHTS[/** @type {keyof typeof LIGHTS} */ (kind)];
        gl.uniform3fv(curtain.uniform("u_light"), lightColours[/** @type {keyof typeof LIGHTS} */ (kind)]);
        gl.uniform1f(curtain.uniform("u_strength"), strength * level);
        gl.uniform1f(curtain.uniform("u_rise"), height * level);
        wall.drawWall(0, wall.behind);
        // In front of the region a full wall would cover it, so only a low edge of light stands there.
        gl.uniform1f(curtain.uniform("u_rise"), 2.4);
        wall.drawWall(wall.behind);
      }
      gl.depthMask(true);
    },

    /** Whether the frame just drawn shows solid ground at a place. Waits for the graphics processor. @param {Float32Array} view @param {readonly number[]} place */
    showsLand(view, [x, y]) {
      const [across, up] = [0, 1].map((axis) => (view[axis] * x + view[4 + axis] * y + view[12 + axis] + 1) / 2);
      const pixel = new Uint8Array(4);
      gl.readPixels(Math.floor(across * canvas.width), Math.floor(up * canvas.height), 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
      return gl.getError() === gl.NO_ERROR && pixel[3] === 255;
    },
  };
}
