import { useEffect, useRef } from "react";
import { flightTarget, glide } from "./flight";
import { canSkip, isShown, onQuality, pixelRatio } from "./quality";

/** Distance flown per screen of scrolling. The belt runs from the hero to the galaxy. */
const SPEED = 6;
const BELT = { from: 3.2, to: 11.6 };
const ROCKS = 36;

// The same belt on every visit, laid out from a fixed seed
const seeded = (seed) => () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};

const createBelt = () => {
  const random = seeded(41);
  return Array.from({ length: ROCKS }, (_, i) => {
    // Alternate sides and keep clear of the middle, where the text is
    const side = i % 2 ? 1 : -1;
    const tilt = (random() - 0.5) * 2.1;
    const offset = 0.52 + random() * 0.45;
    const big = i % 5 === 2;
    return {
      x: Math.cos(tilt) * offset * side,
      y: Math.sin(tilt) * offset,
      z: BELT.from + ((i + random() * 0.8) / ROCKS) * (BELT.to - BELT.from),
      size: big ? 0.11 + random() * 0.05 : 0.022 + random() ** 2 * 0.06,
      shape: i % 3,
      axis: [random() - 0.5, random() - 0.5, random() - 0.5],
      spin: (random() - 0.5) * 0.5,
      angle: random() * 6.28,
    };
  });
};

const normalize = (v) => {
  const l = Math.hypot(...v) || 1;
  return v.map((n) => n / l);
};

/** A sphere pushed in and out into a lumpy, cratered rock. Returns positions and smooth normals. */
const createRock = (seed) => {
  const random = seeded(seed);
  const direction = () => normalize([random() - 0.5, random() - 0.5, random() - 0.5]);
  const lumps = Array.from({ length: 16 }, () => ({ d: direction(), h: (random() - 0.4) * 0.34, w: 2 + random() * 5 }));
  const craters = Array.from({ length: 9 }, () => ({ d: direction(), r: 0.16 + random() * 0.3 }));
  const stretch = [1.25, 0.82 + random() * 0.2, 0.9 + random() * 0.15];

  const g = (1 + Math.sqrt(5)) / 2;
  const points = [
    [-1, g, 0], [1, g, 0], [-1, -g, 0], [1, -g, 0], [0, -1, g], [0, 1, g],
    [0, -1, -g], [0, 1, -g], [g, 0, -1], [g, 0, 1], [-g, 0, -1], [-g, 0, 1],
  ].map(normalize);
  let faces = [
    [0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8],
    [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1],
  ];
  for (let level = 0; level < 4; level++) {
    const middles = new Map();
    const middle = (a, b) => {
      const key = a < b ? `${a}_${b}` : `${b}_${a}`;
      if (!middles.has(key)) {
        points.push(normalize(points[a].map((n, i) => n + points[b][i])));
        middles.set(key, points.length - 1);
      }
      return middles.get(key);
    };
    faces = faces.flatMap(([a, b, c]) => {
      const ab = middle(a, b);
      const bc = middle(b, c);
      const ca = middle(c, a);
      return [[a, ab, ca], [b, bc, ab], [c, ca, bc], [ab, bc, ca]];
    });
  }

  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const shaped = points.map((p) => {
    let height = 0.86;
    lumps.forEach(({ d, h, w }) => {
      height += h * Math.exp((dot(p, d) - 1) * w);
    });
    craters.forEach(({ d, r }) => {
      const away = Math.acos(Math.min(1, dot(p, d))) / r;
      if (away < 1) height -= r * 0.32 * (1 - away * away);
      height += r * 0.07 * Math.exp(-((away - 1.05) ** 2) * 28); // raised rim
    });
    return p.map((n, i) => n * height * stretch[i]);
  });

  const normals = shaped.map(() => [0, 0, 0]);
  faces.forEach(([a, b, c]) => {
    const u = shaped[b].map((n, i) => n - shaped[a][i]);
    const v = shaped[c].map((n, i) => n - shaped[a][i]);
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    [a, b, c].forEach((k) => n.forEach((value, i) => (normals[k][i] += value)));
  });
  return {
    vertices: new Float32Array(shaped.flatMap((p, i) => [...p, ...normalize(normals[i])])),
    indices: new Uint16Array(faces.flat()),
  };
};

const VERTEX = `#version 300 es
in vec3 aPosition; in vec3 aNormal;
uniform vec3 uCenter; uniform vec2 uLens; uniform float uSize; uniform mat3 uTurn;
out vec3 vNormal; out vec3 vLocal; out vec3 vView;
void main() {
  vec3 p = uTurn * aPosition * uSize + uCenter;
  vNormal = uTurn * aNormal; vLocal = aPosition; vView = -p;
  gl_Position = vec4(p.xy * uLens, (p.z - uCenter.z) * 0.5, p.z);
}`;

const FRAGMENT = `#version 300 es
precision highp float;
in vec3 vNormal; in vec3 vLocal; in vec3 vView;
uniform mat3 uTurn; uniform float uAlpha; uniform float uGrain;
out vec4 color;
float hash(vec3 p) { p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float noise(vec3 p) {
  vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
}
float rough(vec3 p) { return noise(p * 5.) * .55 + noise(p * 12.) * .3 + noise(p * 29.) * .15; }
void main() {
  vec3 p = vLocal + 20.; float e = .02, h = rough(p);
  vec3 slope = vec3(rough(p + vec3(e,0,0)), rough(p + vec3(0,e,0)), rough(p + vec3(0,0,e))) - h;
  vec3 n = normalize(normalize(vNormal) - uTurn * slope / e * .16 * uGrain);
  vec3 view = normalize(vView);
  float sun = max(dot(n, normalize(vec3(-.55, .62, -.56))), 0.);
  float edge = pow(1. - max(dot(n, view), 0.), 3.) * max(dot(n, normalize(vec3(.7, -.35, .3))), 0.);
  vec3 stone = mix(vec3(.13, .135, .16), vec3(.36, .335, .32), h);
  vec3 c = stone * (sun * vec3(1.25, 1.18, 1.08) + vec3(.035, .05, .085)) + edge * vec3(.10, .34, .55);
  color = vec4(pow(c, vec3(.85)) * uAlpha, uAlpha);
}`;

const turnMatrix = ([x, y, z], angle) => {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  const k = 1 - c;
  return [c + x * x * k, y * x * k + z * s, z * x * k - y * s, x * y * k - z * s, c + y * y * k, z * y * k + x * s, x * z * k + y * s, y * z * k - x * s, c + z * z * k];
};

const smooth = (from, to, value) => {
  const t = Math.min(1, Math.max(0, (value - from) / (to - from)));
  return t * t * (3 - 2 * t);
};

/** Rocks that rush past while the visitor scrolls from the hero down to the galaxy. */
export default function Asteroids() {
  const canvasRef = useRef(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return undefined;
    const canvas = canvasRef.current;
    const gl = canvas.getContext("webgl2", { alpha: true, antialias: true, powerPreference: "low-power" });
    if (!gl) return undefined; // the page works the same without the rocks

    const program = gl.createProgram();
    [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]].forEach(([type, source]) => {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
    });
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return undefined;
    gl.useProgram(program);
    const uniform = Object.fromEntries(
      ["uCenter", "uLens", "uSize", "uTurn", "uAlpha", "uGrain"].map((name) => [name, gl.getUniformLocation(program, name)])
    );

    const shapes = [11, 57, 203].map((seed) => {
      const { vertices, indices } = createRock(seed);
      const vao = gl.createVertexArray();
      gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);
      ["aPosition", "aNormal"].forEach((name, i) => {
        const place = gl.getAttribLocation(program, name);
        gl.enableVertexAttribArray(place);
        gl.vertexAttribPointer(place, 3, gl.FLOAT, false, 24, i * 12);
      });
      return { vao, count: indices.length };
    });
    const belt = createBelt().map((rock) => ({ ...rock, axis: normalize(rock.axis) })).reverse(); // far ones first

    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.CULL_FACE);
    gl.frontFace(gl.CW); // z points away from the viewer here
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    let width;
    let height;
    let lens;
    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      lens = width * 0.5 + height * 0.4;
      const ratio = pixelRatio(1.5);
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      gl.viewport(0, 0, canvas.width, canvas.height);
    };

    let frame = 0;
    let last = 0;
    let flown = flightTarget();

    const draw = (now) => {
      const moving = Math.abs(flightTarget() - flown) > 0.002;
      if (!isShown(canvas) || (!moving && canSkip(now, last))) {
        frame = requestAnimationFrame(draw);
        return;
      }
      const seconds = Math.min(0.05, (now - last) / 1000);
      last = now;
      const target = flightTarget();
      flown = glide(flown, target, seconds);

      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniform2f(uniform.uLens, (2 * lens) / width, (2 * lens) / height);
      let visible = 0;
      belt.forEach((rock) => {
        const z = rock.z - flown * SPEED;
        const alpha = smooth(3.4, 2.3, z);
        if (alpha === 0 || z < rock.size * 1.6 + 0.04) return;
        const reach = (rock.size * 1.4 * lens) / z;
        if (Math.abs((rock.x * lens) / z) - reach > width / 2 || Math.abs((rock.y * lens) / z) - reach > height / 2) return;
        visible += 1;
        gl.clear(gl.DEPTH_BUFFER_BIT);
        gl.uniform3f(uniform.uCenter, rock.x, rock.y, z);
        gl.uniform1f(uniform.uSize, rock.size);
        gl.uniform1f(uniform.uAlpha, alpha);
        gl.uniform1f(uniform.uGrain, smooth(8, 60, reach)); // small rocks stay clean, not noisy
        gl.uniformMatrix3fv(uniform.uTurn, false, turnMatrix(rock.axis, rock.angle + (now / 1000) * rock.spin + flown * rock.spin * 5));
        const shape = shapes[rock.shape];
        gl.bindVertexArray(shape.vao);
        gl.drawElements(gl.TRIANGLES, shape.count, gl.UNSIGNED_SHORT, 0);
      });

      // Nothing on screen and nothing moving: sleep until the next scroll
      frame = visible || Math.abs(target - flown) > 0.0005 ? requestAnimationFrame(draw) : 0;
    };
    const wake = () => {
      if (frame) return;
      last = performance.now();
      frame = requestAnimationFrame(draw);
    };
    const handleResize = () => {
      resize();
      wake();
    };

    resize();
    wake();
    window.addEventListener("scroll", wake, { passive: true });
    window.addEventListener("resize", handleResize);
    const stopQuality = onQuality(handleResize);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", wake);
      stopQuality();
      window.removeEventListener("resize", handleResize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      style={{ position: "fixed", inset: 0, width: "100%", height: "100%", zIndex: 0, pointerEvents: "none" }}
      aria-hidden="true"
    />
  );
}
