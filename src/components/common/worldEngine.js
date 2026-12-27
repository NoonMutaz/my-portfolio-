// Paints random night-time worlds. A map is
//   { width, height, ground, tones?, routes? }   in map units,
// and its regions are ellipses
//   { at, radius, cities: [{ x, y }], core?: [halfWidth, halfHeight] }.
// `ground` is how far the guaranteed land reaches around a city or text core.

// How far the random coastline may cut into, or grow out of, a continent
const COAST = 0.36;
// Corner radius of the land under a block of text, which rises gently towards its middle
const CORE_ROUNDING = 70;
// Time spent painting per frame, so the landing animation stays smooth
const FRAME_BUDGET_MS = 5;
// Land colour at sea level, and how much higher ground adds to it
const NIGHT = { low: [26, 38, 78], rise: [26, 24, 30] };

/** Smooth 2D noise in [-1, 1]; every seed gives a different world. */
export function createNoise(seed) {
  const hash = (x, y) => {
    let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ seed;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
  };
  const smooth = (t) => t * t * (3 - 2 * t);
  const layer = (x, y) => {
    const xi = Math.floor(x);
    const yi = Math.floor(y);
    const u = smooth(x - xi);
    const v = smooth(y - yi);
    const top = hash(xi, yi) * (1 - u) + hash(xi + 1, yi) * u;
    const bottom = hash(xi, yi + 1) * (1 - u) + hash(xi + 1, yi + 1) * u;
    return top * (1 - v) + bottom * v;
  };

  return (x, y) => {
    let sum = 0;
    let amplitude = 0.5;
    let total = 0;
    for (let octave = 0; octave < 4; octave++) {
      sum += layer(x, y) * amplitude;
      total += amplitude;
      x = x * 2.03 + 17;
      y = y * 2.03 + 31;
      amplitude *= 0.52;
    }
    // Averaged noise bunches up around the middle, so stretch it back out
    return Math.max(-1, Math.min(1, (sum / total - 0.5) * 3.4));
  };
}

/** Positive on land, negative at sea; larger means further from the coast. */
export function createLand({ width, height, ground }, regions, noise) {
  const isLandAt = (distance) => COAST + 0.24 - distance / ground;

  return (x, y) => {
    let best = -9;
    for (const { at, radius, core, cities } of regions) {
      const dx = (x - at[0]) / radius[0];
      const dy = (y - at[1]) / radius[1];
      const distance = dx * dx + dy * dy;
      if (distance > 2.2) continue;
      best = Math.max(best, 1 - COAST - Math.sqrt(distance));
      // The ground under a city is always land, whatever the coastline does
      for (const city of cities) {
        best = Math.max(best, isLandAt(Math.hypot(x - city.x, y - city.y)));
      }
      // So is the ground under a block of text
      if (core) {
        const outX = Math.max(0, Math.abs(x - at[0]) - core[0] + CORE_ROUNDING);
        const outY = Math.max(0, Math.abs(y - at[1]) - core[1] + CORE_ROUNDING);
        const out = Math.hypot(outX, outY);
        const height =
          out < CORE_ROUNDING
            ? isLandAt(0) + (CORE_ROUNDING - (out * out) / CORE_ROUNDING) / (2 * ground)
            : isLandAt(out - CORE_ROUNDING);
        best = Math.max(best, height);
      }
    }
    // Keep coasts off the edge of the map so nothing looks cut off
    const edge = Math.min(x, y, width - x, height - y);
    if (edge < 26) best -= ((26 - edge) / 26) * 0.9;
    // Too far out for the noise to raise land or shallows: skip the expensive part
    return best < -COAST - 0.16 ? -1 : best + noise(x / 95, y / 95) * COAST;
  };
}

/** Flight paths between the first cities of neighbouring continents. */
function paintRoutes(ctx, regions, underText) {
  ctx.fillStyle = "rgba(186, 230, 253, 0.75)";
  regions.slice(1).forEach(({ cities: [to] }, i) => {
    const [from] = regions[i].cities;
    const length = Math.hypot(to.x - from.x, to.y - from.y);
    const bendX = (from.x + to.x) / 2;
    const bendY = Math.min(from.y, to.y) - (Math.abs(to.x - from.x) > 100 ? 90 : 0);
    for (let along = 24; along < length - 20; along += 9) {
      const t = along / length;
      const x = (1 - t) ** 2 * from.x + 2 * t * (1 - t) * bendX + t * t * to.x;
      const y = (1 - t) ** 2 * from.y + 2 * t * (1 - t) * bendY + t * t * to.y;
      if (underText(x, y)) continue;
      ctx.beginPath();
      ctx.arc(x, y, 1.3, 0, Math.PI * 2);
      ctx.fill();
    }
  });
}

function paintLights(ctx, regions, land, underText) {
  const dot = (x, y, r, alpha) => {
    if (underText(x, y)) return;
    ctx.fillStyle = `rgba(253, ${200 + Math.floor(Math.random() * 40)}, 120, ${alpha})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  };

  ctx.globalCompositeOperation = "lighter";
  regions.forEach(({ cities, at, radius }) => {
    // Roads, seen as thin strings of light
    cities.slice(1).forEach((city, i) => {
      const from = cities[i];
      const bendX = (from.x + city.x) / 2 + (Math.random() - 0.5) * 50;
      const bendY = (from.y + city.y) / 2 + (Math.random() - 0.5) * 50;
      for (let t = 0; t <= 1; t += 0.012) {
        const x = (1 - t) ** 2 * from.x + 2 * t * (1 - t) * bendX + t * t * city.x;
        const y = (1 - t) ** 2 * from.y + 2 * t * (1 - t) * bendY + t * t * city.y;
        if (land(x, y) > 0) dot(x + Math.random() * 2, y + Math.random() * 2, 0.7, 0.2 + Math.random() * 0.35);
      }
    });

    // Suburbs thin out with distance from each city
    cities.forEach(({ x: cx, y: cy }) => {
      const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, 52);
      glow.addColorStop(0, "rgba(251, 191, 36, 0.26)");
      glow.addColorStop(1, "rgba(251, 191, 36, 0)");
      ctx.fillStyle = glow;
      ctx.fillRect(cx - 52, cy - 52, 104, 104);
      for (let i = 0; i < 230; i++) {
        const angle = Math.random() * Math.PI * 2;
        const distance = Math.random() ** 1.9 * 62;
        const x = cx + Math.cos(angle) * distance;
        const y = cy + Math.sin(angle) * distance * 0.8;
        if (land(x, y) > 0) dot(x, y, 0.4 + Math.random() * 0.8, 0.25 + Math.random() * 0.65);
      }
    });

    // Small towns scattered over the rest of the continent
    for (let i = 0; i < 150; i++) {
      const x = at[0] + (Math.random() * 2 - 1) * radius[0];
      const y = at[1] + (Math.random() * 2 - 1) * radius[1];
      if (land(x, y) > 0.03) dot(x, y, 0.4 + Math.random() * 0.6, 0.15 + Math.random() * 0.4);
    }
  });
  ctx.globalCompositeOperation = "source-over";
}

/** Paints the world bit by bit, a few milliseconds per frame. */
export function paintWorld(canvas, map, regions, onDone) {
  const { width, height, tones = NIGHT, routes } = map;
  // Phones show the small map at a high pixel density
  const density = width < 600 ? 2 : 1.25;
  const w = Math.round(width * density);
  const h = Math.round(height * density);
  canvas.width = w;
  canvas.height = h;

  const ctx = canvas.getContext("2d");
  const image = ctx.createImageData(w, h);
  const noise = createNoise(Math.floor(Math.random() * 2 ** 31));
  const land = createLand(map, regions, noise);
  let frame;
  let row = 0;

  const step = () => {
    const start = performance.now();
    for (; row < h && performance.now() - start < FRAME_BUDGET_MS; row++) {
      let previous = land(-1 / density, row / density);
      for (let px = 0; px < w; px++) {
        const level = land(px / density, row / density);
        const i = (row * w + px) * 4;
        if (level > 0) {
          // Light comes from the left, like on the planets
          const relief = Math.max(-26, Math.min(26, (level - previous) * 420 * density));
          const lift = Math.min(1, level * 1.8);
          const coast = level < 0.014 ? 70 : 0;
          image.data[i] = tones.low[0] + lift * tones.rise[0] + relief + coast * 0.6;
          image.data[i + 1] = tones.low[1] + lift * tones.rise[1] + relief + coast;
          image.data[i + 2] = tones.low[2] + lift * tones.rise[2] + relief + coast * 1.3;
          image.data[i + 3] = 242;
        } else {
          // Shallow water glows faintly, then fades into the planet itself
          const shallow = Math.max(0, 1 + level / 0.16);
          image.data[i] = 30 + shallow * 26;
          image.data[i + 1] = 64 + shallow * 80;
          image.data[i + 2] = 140 + shallow * 80;
          image.data[i + 3] = shallow * shallow * 105;
        }
        previous = level;
      }
    }

    if (row < h) {
      frame = requestAnimationFrame(step);
      return;
    }
    ctx.putImageData(image, 0, 0);
    ctx.scale(density, density);
    // Keep the ground dark wherever text is printed on it
    const underText = (x, y) =>
      regions.some(({ at, core }) => core && Math.abs(x - at[0]) < core[0] + 8 && Math.abs(y - at[1]) < core[1]);
    paintLights(ctx, regions, land, underText);
    if (routes) paintRoutes(ctx, regions, underText);
    onDone();
  };

  frame = requestAnimationFrame(step);
  return () => cancelAnimationFrame(frame);
}
