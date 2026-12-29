import { isReduced } from "./quality";

// A planet lit in real time with WebGL. Its terrain and clouds are computed once into a map,
// so every frame after that only needs a few lookups per pixel.
const MAP_WIDTH = 2048;
// Computing it is the heaviest moment of the page, so weaker devices get a quarter of the work
const SMALL_MAP_WIDTH = 1024;
// The canvas is larger than the globe, to leave room for the glow of the atmosphere
export const CANVAS_SCALE = 1.3;

const VERTEX = `#version 300 es
in vec2 corner;
out vec2 at;
void main() { at = corner; gl_Position = vec4(corner, 0.0, 1.0); }`;

// Map channels: height, clouds, slope to the east, slope to the north
const MAP = `#version 300 es
precision highp float;
in vec2 at;
out vec4 result;
float hash(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float noise(vec3 p) {
  vec3 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(mix(hash(i), hash(i + vec3(1, 0, 0)), f.x), mix(hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)), f.x), f.y),
    mix(mix(hash(i + vec3(0, 0, 1)), hash(i + vec3(1, 0, 1)), f.x), mix(hash(i + vec3(0, 1, 1)), hash(i + vec3(1, 1, 1)), f.x), f.y),
    f.z);
}
float fbm(vec3 p, int octaves) {
  float sum = 0.0, size = 0.5;
  for (int i = 0; i < octaves; i++) { sum += size * noise(p); p = p * 2.03 + 11.7; size *= 0.5; }
  return sum;
}
float height(vec3 p) {
  vec3 bent = p * 1.7 + 21.0 + 0.9 * (vec3(fbm(p * 2.0 + 5.0, 4), fbm(p * 2.0 + 15.0, 4), fbm(p * 2.0 + 25.0, 4)) - 0.5);
  float land = fbm(bent, 7);
  float ridges = 1.0 - abs(2.0 * fbm(p * 5.0 + 40.0, 6) - 1.0);
  return clamp(land + (ridges - 0.8) * 0.3 * smoothstep(0.48, 0.62, land), 0.0, 1.0);
}
vec3 onSphere(vec2 lonLat) { return vec3(cos(lonLat.y) * sin(lonLat.x), sin(lonLat.y), cos(lonLat.y) * cos(lonLat.x)); }
void main() {
  vec2 lonLat = at * vec2(3.14159265, 1.57079632);
  vec3 p = onSphere(lonLat);
  vec3 east = vec3(cos(lonLat.x), 0.0, -sin(lonLat.x));
  vec3 north = cross(p, east);
  float here = height(p);
  const float STEP = 0.006;
  float slopeEast = (height(normalize(p + east * STEP)) - here) / STEP;
  float slopeNorth = (height(normalize(p + north * STEP)) - here) / STEP;
  vec3 wind = vec3(p.x, p.y * 1.9, p.z) * 2.3 + 60.0;
  wind += 1.5 * (vec3(fbm(wind * 0.9, 4), fbm(wind * 0.9 + 9.0, 4), fbm(wind * 0.9 + 19.0, 4)) - 0.5);
  float clouds = smoothstep(0.47, 0.75, fbm(wind, 7));
  result = vec4(here, clouds, clamp(slopeEast * 0.1 + 0.5, 0.0, 1.0), clamp(slopeNorth * 0.1 + 0.5, 0.0, 1.0));
}`;

const PLANET = `#version 300 es
precision highp float;
in vec2 at;
out vec4 result;
uniform sampler2D map;
uniform float turn;
uniform float pixel;
uniform vec2 nudge;
const float SEA = 0.505;
float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec2 lonLat(vec3 p) { return vec2(atan(p.x, p.z) / 6.2831853 + 0.5, asin(clamp(p.y, -1.0, 1.0)) / 3.14159265 + 0.5); }
void main() {
  vec2 p = at * ${CANVAS_SCALE.toFixed(2)};
  float r = length(p);
  vec3 sun = normalize(vec3(-0.62 + nudge.x * 0.22, 0.5 + nudge.y * 0.22, 0.5));
  vec3 sky = vec3(0.32, 0.72, 1.0);

  // Glow of the air outside the globe, only on the sunny side
  float facing = dot(p / max(r, 0.001), normalize(sun.xy));
  float sunny = smoothstep(-0.55, 0.9, facing);
  float outside = max(r - 1.0, 0.0);
  float glow = (exp(-outside * 34.0) * 0.75 + exp(-outside * 9.0) * 0.26) * sunny * smoothstep(${CANVAS_SCALE.toFixed(2)}, 1.05, r);
  vec4 color = vec4(sky * glow, glow * 0.85);

  float disc = smoothstep(1.0 + pixel, 1.0 - pixel, r);
  if (disc > 0.0) {
    vec2 q = p * min(1.0, 0.9995 / max(r, 0.001));
    vec3 n = vec3(q, sqrt(max(0.0, 1.0 - dot(q, q))));
    // Lean the axis, then turn around it
    const float ROLL = -0.32, PITCH = 0.3;
    mat3 lean = mat3(1, 0, 0, 0, cos(PITCH), -sin(PITCH), 0, sin(PITCH), cos(PITCH)) * mat3(cos(ROLL), -sin(ROLL), 0, sin(ROLL), cos(ROLL), 0, 0, 0, 1);
    vec3 g = lean * n, light = lean * sun, view = lean * vec3(0, 0, 1);
    vec2 uv = lonLat(g);
    vec4 ground = textureLod(map, uv - vec2(turn, 0.0), 0.0);
    // Clouds drift a little faster than the ground, and float above it
    float drift = turn * 1.35;
    vec3 above = normalize(g + view * 0.012);
    float clouds = textureLod(map, lonLat(above) - vec2(drift, 0.0), 0.0).g;
    float shadow = textureLod(map, lonLat(normalize(g + light * 0.03)) - vec2(drift, 0.0), 0.0).g;

    float land = smoothstep(SEA - 0.006, SEA + 0.006, ground.r);
    vec3 east = normalize(vec3(g.z, 0.0, -g.x) + 1e-5), north = cross(g, east);
    vec2 slope = (ground.ba - 0.5) * 10.0;
    vec3 rough = normalize(g - (east * slope.x + north * slope.y) * 0.34 * land);

    float high = clamp((ground.r - SEA) / 0.2, 0.0, 1.0);
    float depth = clamp((SEA - ground.r) / 0.16, 0.0, 1.0);
    vec3 sea = mix(vec3(0.05, 0.42, 0.66), vec3(0.008, 0.075, 0.24), sqrt(depth));
    vec3 soil = mix(vec3(0.08, 0.33, 0.38), vec3(0.34, 0.46, 0.58), smoothstep(0.08, 0.7, high));
    soil = mix(soil, vec3(0.92, 0.97, 1.0), smoothstep(0.72, 1.05, high + abs(g.y) * 0.3));
    vec3 base = mix(sea, soil, land);
    base = mix(base, vec3(0.86, 0.94, 1.0), smoothstep(0.92, 1.0, abs(g.y) + (ground.r - 0.5) * 0.5));

    float sunHeight = dot(g, light);
    float day = smoothstep(-0.06, 0.22, sunHeight);
    float lit = max(dot(rough, light), 0.0) * day;
    vec3 surface = base * (lit * 2.1 * (1.0 - shadow * 0.55) + 0.012);
    float glint = pow(max(dot(reflect(-light, g), view), 0.0), 42.0) * (1.0 - land) * (1.0 - clouds);
    surface += vec3(1.0, 0.93, 0.8) * glint * 0.75 * day;

    // Towns light up on the night side, near the coasts
    vec2 cell = (uv - vec2(turn, 0.0)) * vec2(420.0, 210.0), id = floor(cell);
    vec2 spot = fract(cell) - 0.5 - (vec2(hash(id), hash(id + 7.0)) - 0.5) * 0.6;
    float town = step(0.8, hash(id + 3.0)) * exp(-dot(spot, spot) * 26.0) * land * (1.0 - smoothstep(0.12, 0.5, high));
    surface += vec3(1.0, 0.68, 0.32) * town * (1.0 - smoothstep(-0.12, 0.06, sunHeight)) * (1.0 - clouds * 0.8) * 0.75;

    vec3 cloudColor = mix(vec3(1.0, 0.72, 0.5), vec3(1.0), smoothstep(0.0, 0.35, sunHeight)) * (max(sunHeight, 0.0) * 1.35 + 0.05) * day;
    surface = mix(surface, cloudColor + 0.006, clouds * 0.86);

    // Air: thicker towards the edge, warm where day turns into night
    float edge = pow(1.0 - n.z, 2.6);
    surface += sky * (edge * 1.05 + 0.05) * smoothstep(-0.25, 0.55, sunHeight);
    surface += vec3(1.0, 0.46, 0.24) * 0.03 * exp(-pow((sunHeight - 0.03) / 0.09, 2.0));
    surface = 1.0 - exp(-surface * 1.35);
    surface = pow(surface, vec3(0.86));
    color = mix(color, vec4(surface, 1.0), disc);
  }
  result = color;
}`;

function createProgram(gl, fragment) {
  const program = gl.createProgram();
  [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, fragment],
  ].forEach(([type, source]) => {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  });
  gl.bindAttribLocation(program, 0, "corner");
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program) || "WebGL link failed");
  return program;
}

/** Returns `{ draw(turn, nudge), resize(size), dispose() }`, or null where WebGL 2 is not available. */
export function createPlanetRenderer(canvas) {
  const mapWidth = isReduced() ? SMALL_MAP_WIDTH : MAP_WIDTH;
  const gl = canvas.getContext("webgl2", { alpha: true, antialias: false, powerPreference: "low-power" });
  if (!gl || gl.isContextLost()) return null;

  try {
    const triangle = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, triangle);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

    const map = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, map);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, mapWidth, mapWidth / 2);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const target = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, target);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, map, 0);
    const mapProgram = createProgram(gl, MAP);
    gl.useProgram(mapProgram);
    gl.viewport(0, 0, mapWidth, mapWidth / 2);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.deleteFramebuffer(target);
    gl.deleteProgram(mapProgram);

    const program = createProgram(gl, PLANET);
    gl.useProgram(program);
    const [turnAt, nudgeAt, pixelAt] = ["turn", "nudge", "pixel"].map((name) => gl.getUniformLocation(program, name));

    return {
      resize(size) {
        canvas.width = canvas.height = size;
        gl.viewport(0, 0, size, size);
        gl.uniform1f(pixelAt, (CANVAS_SCALE * 1.5) / size);
      },
      draw(turn, [x, y]) {
        gl.uniform1f(turnAt, turn);
        gl.uniform2f(nudgeAt, x, y);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      },
      dispose() {
        gl.deleteProgram(program);
        gl.deleteTexture(map);
        gl.deleteBuffer(triangle);
      },
    };
  } catch (error) {
    console.warn("Falling back to the simple planet:", error);
    return null;
  }
}
