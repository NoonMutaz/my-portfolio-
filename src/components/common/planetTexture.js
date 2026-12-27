// Cloud map of a planet, wrapped seamlessly around a sphere: x is longitude, y is latitude.
// It is computed once per planet in small slices, so it never holds up the page.
const WIDTH = 1024; // a power of two, so longitudes wrap with a bit mask
const HEIGHT = 384;
const SLICE_MS = 5;
// The planet leans to the side and slightly towards the viewer, which shows its north pole
const ROLL = (18 * Math.PI) / 180;
const PITCH = (16 * Math.PI) / 180;

const textures = new Map();

const toRgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

function createNoise(seed) {
  const hash = (x, y, z) => {
    let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1440662683) ^ Math.imul(seed, 971);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
  };
  const smooth = (t) => t * t * (3 - 2 * t);
  const mix = (a, b, t) => a + (b - a) * t;

  return (x, y, z) => {
    const xi = Math.floor(x);
    const yi = Math.floor(y);
    const zi = Math.floor(z);
    const u = smooth(x - xi);
    const v = smooth(y - yi);
    const w = smooth(z - zi);
    const side = (k) =>
      mix(
        mix(hash(xi, yi, k), hash(xi + 1, yi, k), u),
        mix(hash(xi, yi + 1, k), hash(xi + 1, yi + 1, k), u),
        v
      );
    return mix(side(zi), side(zi + 1), w);
  };
}

function paintRow(pixels, row, noise, bands, cloud) {
  const latitude = (row / (HEIGHT - 1) - 0.5) * Math.PI;
  const up = Math.sin(latitude);
  const around = Math.cos(latitude);
  const shade = (up * 100 + 130) / 260;
  const next = Math.max(1, bands.findIndex(({ at }) => at >= shade));
  const [from, to] = [bands[next - 1], bands[next]];
  const blend = (shade - from.at) / (to.at - from.at);

  for (let column = 0; column < WIDTH; column++) {
    const longitude = (column / WIDTH) * Math.PI * 2;
    let x = Math.cos(longitude) * around * 1.5 + 40;
    let y = up * 4.6 + 40;
    let z = Math.sin(longitude) * around * 1.5 + 40;
    // Bend the bands a little, like jet streams
    y += (noise(x * 1.3 + 9, y * 0.5, z * 1.3) - 0.5) * 1.5;
    let sum = 0;
    let amplitude = 0.5;
    for (let octave = 0; octave < 4; octave++) {
      sum += noise(x, y, z) * amplitude;
      amplitude *= 0.5;
      x *= 2.03;
      y *= 2.03;
      z *= 2.03;
    }
    const cover = Math.max(0, Math.min(1, (sum / 0.9375 - 0.43) * 3.4)) * 0.6;
    const [r, g, b] = [0, 1, 2].map((i) => {
      const ground = from.rgb[i] + (to.rgb[i] - from.rgb[i]) * blend;
      return ground + (cloud[i] - ground) * cover;
    });
    pixels[row * WIDTH + column] = (255 << 24) | (b << 16) | (g << 8) | r;
  }
}

/** Calls `onReady(texture)`, at once if this planet was painted before. Returns a cancel function. */
export function requestTexture(stops, seed, onReady) {
  const key = `${stops[0]}-${seed}`;
  let entry = textures.get(key);
  if (entry?.done) {
    onReady(entry.pixels);
    return () => {};
  }
  if (!entry) {
    entry = { pixels: new Uint32Array(WIDTH * HEIGHT), done: false, waiting: new Set() };
    textures.set(key, entry);
    const noise = createNoise(seed);
    const bands = stops.map((color, i) => ({ at: [0, 0.3, 0.55, 0.75, 1][i], rgb: toRgb(color) }));
    const cloud = toRgb(stops[0]).map((channel) => (channel + 255) / 2);
    let row = 0;
    const slice = () => {
      const start = performance.now();
      while (row < HEIGHT && performance.now() - start < SLICE_MS) paintRow(entry.pixels, row++, noise, bands, cloud);
      if (row < HEIGHT) {
        setTimeout(slice, 8);
        return;
      }
      entry.done = true;
      entry.waiting.forEach((callback) => callback(entry.pixels));
      entry.waiting.clear();
    };
    setTimeout(slice, 0);
  }
  entry.waiting.add(onReady);
  return () => entry.waiting.delete(onReady);
}

/** Where on the cloud map each pixel of a `size` × `size` picture of the planet looks. */
function project(size, visit) {
  for (let py = 0; py < size; py++) {
    for (let px = 0; px < size; px++) {
      let x = ((px + 0.5) / size) * 2 - 1;
      let y = ((py + 0.5) / size) * 2 - 1;
      // Corners are clipped away later; give them the colour of the nearest edge
      const r = Math.hypot(x, y);
      if (r > 0.999) {
        x *= 0.999 / r;
        y *= 0.999 / r;
      }
      const z = Math.sqrt(1 - x * x - y * y);
      const across = x * Math.cos(ROLL) - y * Math.sin(ROLL);
      const down = x * Math.sin(ROLL) + y * Math.cos(ROLL);
      const height = down * Math.cos(PITCH) - z * Math.sin(PITCH);
      const depth = down * Math.sin(PITCH) + z * Math.cos(PITCH);
      const longitude = (Math.atan2(across, depth) / (Math.PI * 2) + 0.5) * WIDTH;
      const latitude = (Math.asin(Math.max(-1, Math.min(1, height))) / Math.PI + 0.5) * (HEIGHT - 1);
      visit(py * size + px, longitude, latitude);
    }
  }
}

/** Returns `draw(turn)` for a small, spinning planet: fast, one table lookup per pixel. */
export function createSpinner(canvas, texture, size) {
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d");
  const image = ctx.createImageData(size, size);
  const out = new Uint32Array(image.data.buffer);
  const rows = new Uint32Array(size * size);
  const columns = new Uint16Array(size * size);
  project(size, (i, longitude, latitude) => {
    rows[i] = Math.round(latitude) * WIDTH;
    columns[i] = longitude;
  });

  return (turn) => {
    const shift = WIDTH - Math.floor((turn % 1) * WIDTH);
    for (let i = 0; i < out.length; i++) out[i] = texture[rows[i] + ((columns[i] + shift) & (WIDTH - 1))];
    ctx.putImageData(image, 0, 0);
  };
}

/** Draws one large, smooth picture of the planet as it is turned right now. */
export function drawStill(canvas, texture, size, turn) {
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d");
  const image = ctx.createImageData(size, size);
  const shift = WIDTH - Math.floor((turn % 1) * WIDTH);
  project(size, (i, longitude, latitude) => {
    const column = Math.floor(longitude);
    const row = Math.min(HEIGHT - 2, Math.floor(latitude));
    const u = longitude - column;
    const v = latitude - row;
    const left = (column + shift) & (WIDTH - 1);
    const right = (left + 1) & (WIDTH - 1);
    const [a, b, c, d] = [
      texture[row * WIDTH + left],
      texture[row * WIDTH + right],
      texture[(row + 1) * WIDTH + left],
      texture[(row + 1) * WIDTH + right],
    ];
    for (let channel = 0; channel < 3; channel++) {
      const bits = channel * 8;
      const top = ((a >> bits) & 255) * (1 - u) + ((b >> bits) & 255) * u;
      const bottom = ((c >> bits) & 255) * (1 - u) + ((d >> bits) & 255) * u;
      image.data[i * 4 + channel] = top * (1 - v) + bottom * v;
    }
    image.data[i * 4 + 3] = 255;
  });
  ctx.putImageData(image, 0, 0);
}
