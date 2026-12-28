// Draws a painted world (see worldEngine) wrapped around a globe.

/** The canvas is larger than the globe, to leave room for the glow of its air. */
export const GLOBE_CANVAS = 1.18;

const VERTEX = `#version 300 es
in vec2 corner;
out vec2 at;
void main() { at = corner; gl_Position = vec4(corner, 0.0, 1.0); }`;

const FRAGMENT = `#version 300 es
precision highp float;
in vec2 at;
out vec4 result;
uniform sampler2D world;
uniform float turn;   // radians
uniform float around; // radians covered by the whole picture
uniform float start;  // where in the picture the turn begins
uniform float pixel;
uniform vec3 air, bright, deep;
float hash(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float noise(vec3 p) {
  vec3 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(mix(hash(i), hash(i + vec3(1, 0, 0)), f.x), mix(hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)), f.x), f.y),
    mix(mix(hash(i + vec3(0, 0, 1)), hash(i + vec3(1, 0, 1)), f.x), mix(hash(i + vec3(0, 1, 1)), hash(i + vec3(1, 1, 1)), f.x), f.y),
    f.z);
}
void main() {
  vec2 p = at * ${GLOBE_CANVAS.toFixed(2)};
  float r = length(p);
  vec3 sun = normalize(vec3(-0.5, 0.6, 0.62));
  float sunny = smoothstep(-0.7, 0.9, dot(p / max(r, 0.001), normalize(sun.xy)));
  float outside = max(r - 1.0, 0.0);
  float glow = (exp(-outside * 40.0) * 0.6 + exp(-outside * 13.0) * 0.28) * (0.25 + 0.75 * sunny) * smoothstep(${GLOBE_CANVAS.toFixed(2)}, 1.04, r);
  vec4 color = vec4(air * glow, glow * 0.8);

  float disc = smoothstep(1.0 + pixel, 1.0 - pixel, r);
  if (disc > 0.0) {
    vec2 q = p * min(1.0, 0.9995 / max(r, 0.001));
    vec3 n = vec3(q, sqrt(max(0.0, 1.0 - dot(q, q))));
    float light = max(dot(n, sun), 0.0);

    // Bands of cloud over the sea turn along with the land
    vec3 g = vec3(n.x * cos(turn) + n.z * sin(turn), n.y, n.z * cos(turn) - n.x * sin(turn));
    float band = noise(vec3(g.x * 1.6, g.y * 6.0 + noise(g * 3.0) * 1.4, g.z * 1.6) + 9.0) * 0.65 + noise(g * 7.0 + 30.0) * 0.35;
    vec3 sea = mix(deep, bright, 0.12 + 0.55 * light * (0.55 + 0.75 * band)) * (0.32 + 0.6 * light);

    vec2 uv = vec2((atan(n.x, n.z) + turn) / around + start, 0.5 - asin(clamp(n.y, -1.0, 1.0)) / 3.14159265);
    vec4 land = textureLod(world, uv, 0.0);
    vec3 surface = sea * (1.0 - land.a) + land.rgb * (0.62 + 0.5 * light);
    surface *= mix(0.35, 1.0, smoothstep(0.0, 0.55, n.z));
    surface += air * pow(1.0 - n.z, 3.0) * (0.15 + 0.75 * sunny);
    color = mix(color, vec4(surface, 1.0), disc);
  }
  result = color;
}`;

const toRgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);

/** Without WebGL the globe is a flat disc that slides past. */
function createFlatRenderer(canvas, world, { stops, around, start }) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  return {
    resize(size) {
      canvas.width = canvas.height = size;
    },
    draw(turn) {
      const size = canvas.width;
      const radius = size / 2 / GLOBE_CANVAS;
      const unit = (radius * Math.PI) / world.height;
      const width = world.width * unit;
      const middle = ((turn / around + start) % 1) * width;
      ctx.clearRect(0, 0, size, size);
      ctx.save();
      ctx.beginPath();
      ctx.arc(size / 2, size / 2, radius, 0, Math.PI * 2);
      ctx.clip();
      ctx.fillStyle = stops[4];
      ctx.fillRect(0, 0, size, size);
      for (const lap of [-1, 0, 1]) {
        ctx.drawImage(world, size / 2 - middle + lap * width, size / 2 - (radius * Math.PI) / 2, width, radius * Math.PI);
      }
      ctx.restore();
    },
    dispose() {},
  };
}

/**
 * `world` is the painted canvas, `around` the angle it covers and `start` the share of it that faces
 * the viewer at turn 0. Returns `{ resize(size), draw(turn), dispose() }`.
 */
export function createGlobeRenderer(canvas, world, { stops, around, start }) {
  const gl = canvas.getContext("webgl2", { alpha: true, antialias: false, powerPreference: "low-power" });
  if (!gl) return createFlatRenderer(canvas, world, { stops, around, start });

  const program = gl.createProgram();
  [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, FRAGMENT],
  ].forEach(([type, source]) => {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  });
  gl.bindAttribLocation(program, 0, "corner");
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.warn("The globe cannot be drawn:", gl.getProgramInfoLog(program));
    return null;
  }
  gl.useProgram(program);

  const triangle = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, triangle);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, world);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

  const at = (name) => gl.getUniformLocation(program, name);
  gl.uniform1f(at("around"), around);
  gl.uniform1f(at("start"), start);
  gl.uniform3fv(at("air"), toRgb(stops[0]));
  gl.uniform3fv(at("bright"), toRgb(stops[1]));
  gl.uniform3fv(at("deep"), toRgb(stops[4]));
  const turnAt = at("turn");
  const pixelAt = at("pixel");

  return {
    resize(size) {
      canvas.width = canvas.height = size;
      gl.viewport(0, 0, size, size);
      gl.uniform1f(pixelAt, (GLOBE_CANVAS * 1.5) / size);
    },
    draw(turn) {
      gl.uniform1f(turnAt, turn);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    dispose() {
      gl.deleteProgram(program);
      gl.deleteTexture(texture);
      gl.deleteBuffer(triangle);
    },
  };
}
