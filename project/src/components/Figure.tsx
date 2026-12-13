import { useEffect, useRef, type ReactNode } from 'react';
import { scoreColor } from '../lib/moods';
import { NOISE, runShader } from '../lib/shader';

export type Point = [number, number, number];

// Places on the figure that can be pointed at.
export const HEAD: Point = [0, 0.86, 0.36];
export const THROAT: Point = [0, -0.16, 0.12];
export const HEART: Point = [0.17, -0.8, 0.24];
export const SHOULDER: Point = [-0.62, -0.52, 0.08];

const DISTANCE = 6; // From the camera to the figure.
const LENS = 3.1;

// A bust modelled with formulas rather than a 3D file, so there is nothing to
// download. Left and right are mirrored, which halves the work.
const FRAGMENT = `
precision highp float;
uniform vec2 size, turn;
uniform float time, bow, breath, zoom, lift, focus_;
uniform vec3 main_, spot;
${NOISE}
float smin(float a, float b, float k) { float h = max(k - abs(a - b), 0.0) / k; return min(a, b) - h * h * k * 0.25; }
float smax(float a, float b, float k) { return -smin(-a, -b, k); }
float ball(vec3 p, vec3 r) { float k = length(p / r); return k * (k - 1.0) / length(p / (r * r)); }
float rod(vec3 p, vec3 a, vec3 b, float ra, float rb) {
  vec3 q = p - a, d = b - a;
  float h = clamp(dot(q, d) / dot(d, d), 0.0, 1.0);
  return length(q - d * h) - mix(ra, rb, h);
}
mat2 rot(float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }

const vec3 NECK = vec3(0.0, -0.02, -0.1);
// Undoes the turn of the head, more the higher up the neck.
vec3 pose(vec3 p) {
  float k = smoothstep(-0.42, 0.16, p.y);
  p -= NECK;
  p.yz = rot((bow - turn.y) * k) * p.yz;
  p.xz = rot(turn.x * k) * p.xz;
  return p + NECK;
}

float map(vec3 w) {
  vec3 p = pose(w);
  p.x = sqrt(p.x * p.x + 0.0009); // Mirrored, with no seam down the middle.
  // Skull, jaw and chin.
  float d = ball(p - vec3(0.0, 0.75, -0.05), vec3(0.365, 0.41, 0.44));
  d = smin(d, ball(p - vec3(0.0, 0.43, 0.1), vec3(0.27, 0.35, 0.28)), 0.2);
  d = smin(d, ball(p - vec3(0.0, 0.15, 0.25), vec3(0.115, 0.07, 0.09)), 0.16);
  d = smin(d, ball(p - vec3(0.19, 0.47, 0.22), vec3(0.09, 0.09, 0.1)), 0.14);
  if (p.y > 0.0 && p.z > 0.1 && d < 0.2) {
    // Brow, then the hollow of the eye with a closed lid in it.
    d = smin(d, rod(p, vec3(0.05, 0.685, 0.37), vec3(0.21, 0.69, 0.27), 0.026, 0.02), 0.13);
    d = smax(d, -ball(p - vec3(0.135, 0.6, 0.42), vec3(0.08, 0.05, 0.08)), 0.13);
    d = smin(d, ball(p - vec3(0.135, 0.597, 0.285), vec3(0.078, 0.05, 0.062)), 0.05);
    // Nose.
    d = smin(d, rod(p, vec3(0.0, 0.66, 0.375), vec3(0.0, 0.465, 0.465), 0.02, 0.034), 0.1);
    d = smin(d, ball(p - vec3(0.042, 0.447, 0.418), vec3(0.028, 0.024, 0.034)), 0.05);
    // Closed lips, with the smallest smile.
    float up = p.x * p.x * 0.9;
    d = smin(d, ball(p - vec3(0.0, 0.331 + up, 0.368), vec3(0.082, 0.021, 0.034)), 0.045);
    d = smin(d, ball(p - vec3(0.0, 0.29 + up, 0.362), vec3(0.068, 0.026, 0.037)), 0.045);
  }
  // Ears.
  float ear = ball(p - vec3(0.375, 0.56, -0.05), vec3(0.04, 0.12, 0.075));
  ear = smax(ear, -ball(p - vec3(0.425, 0.575, -0.02), vec3(0.035, 0.07, 0.035)), 0.05);
  d = smin(d, ear, 0.06);
  // Neck, shoulders and chest.
  d = smin(d, rod(p, vec3(0.0, 0.3, -0.1), vec3(0.0, -0.45, -0.12), 0.175, 0.185), 0.1);
  if (p.y < 0.2) {
    vec3 b = p - vec3(0.0, -1.12, -0.13);
    float swell = 1.0 + breath * 0.035;
    float body = ball(b, vec3(0.6, 0.72, 0.33 * swell));
    body = smin(body, rod(p, vec3(0.04, -0.22, -0.15), vec3(0.56, -0.5, -0.14), 0.12, 0.13), 0.22);
    body = smin(body, rod(p, vec3(0.64, -0.6, -0.13), vec3(0.76, -1.7, -0.1), 0.17, 0.13), 0.14);
    body = smin(body, rod(p, vec3(0.06, -0.445, 0.085), vec3(0.5, -0.4, -0.01), 0.0, 0.0), 0.2);
    body = smin(body, ball(p - vec3(0.2, -0.86, 0.0), vec3(0.3, 0.22, 0.17 * swell)), 0.3);
    d = smin(d, body, 0.12);
  }
  return d;
}

vec3 normal(vec3 p) {
  vec2 e = vec2(0.0025, -0.0025);
  return normalize(e.xyy * map(p + e.xyy) + e.yyx * map(p + e.yyx) + e.yxy * map(p + e.yxy) + e.xxx * map(p + e.xxx));
}

// The pale liquid world that the pearl reflects.
vec3 world(vec3 d) {
  float t = time * 0.06;
  float f = noise(d * 0.75 + vec3(0.0, t, -t));
  float a = noise(d * vec3(1.1, 0.8, 1.0) + f * 0.6 + vec3(t, 0.0, 4.0));
  float b = noise(d * vec3(0.8, 1.3, 0.9) - f * 0.5 + vec3(7.0, -t, 0.0));
  vec3 c = mix(vec3(0.42, 0.56, 0.93), vec3(0.68, 0.64, 0.95), smoothstep(-0.5, 0.5, a));
  c = mix(c, vec3(0.97, 0.86, 0.91), smoothstep(0.0, 0.75, b));
  c = mix(c, mix(main_, vec3(1.0), 0.35), smoothstep(-0.3, 0.8, f) * 0.45);
  return c;
}

void main() {
  float unit = min(size.x * 1.3, size.y); // On narrow screens the shoulders may run off.
  vec2 uv = (gl_FragCoord.xy * 2.0 - size) / unit;
  float far = ${DISTANCE.toFixed(1)};
  vec3 ro = vec3(0.0, lift, far);
  vec3 rd = normalize(vec3(uv / zoom, -${LENS.toFixed(1)}));
  float t = far - 1.4, near = 1.0, d = 0.0;
  bool hit = false;
  for (int i = 0; i < 56; i++) {
    d = map(ro + rd * t);
    near = min(near, d / t);
    if (d < 0.0012 * t * 0.4) { hit = true; break; }
    t += d * 0.85;
    if (t > far + 1.6) break;
  }
  float pixel = 2.0 / (unit * zoom * ${LENS.toFixed(1)});
  float cover = hit ? 1.0 : 1.0 - smoothstep(0.0, pixel * 1.6, near);
  vec3 p = ro + rd * t;
  if (cover < 0.01) {
    gl_FragColor = vec4(0.0);
    return;
  }
  vec3 n = normal(p);
  vec3 q = pose(p);
  float facing = max(dot(n, -rd), 0.0);
  float rim = pow(1.0 - facing, 2.6);

  // Creases and hollows gather a little blue shade.
  float shade = clamp(map(p + n * 0.09) / 0.09, 0.0, 1.0) * 0.6 + clamp(map(p + n * 0.25) / 0.25, 0.0, 1.0) * 0.4;
  vec3 sun = normalize(vec3(-0.45, 0.75, 0.6));
  float day = dot(n, sun) * 0.5 + 0.5;

  // Half mirror, half satin: a full mirror looks like metal.
  vec3 color = world(normalize(mix(n, reflect(rd, n), 0.32)) * 0.95 + vec3(0.0, 0.0, q.y * 0.15));
  color = mix(color, vec3(1.0), 0.16) * mix(vec3(0.6, 0.64, 0.88), vec3(1.06), smoothstep(0.1, 0.95, day));
  color = mix(color * vec3(0.66, 0.7, 0.9), color, shade);
  // Mother of pearl: thin bands of colour where the surface turns away.
  vec3 film = 0.5 + 0.5 * cos(6.2832 * (facing * 1.3 + vec3(0.0, 0.33, 0.62)) + noise(q * 1.4 + time * 0.05) * 2.0);
  color = mix(color, mix(film, vec3(1.0), 0.45), 0.2 * (1.0 - facing * 0.6));
  color += pow(max(dot(reflect(-sun, n), -rd), 0.0), 18.0) * 0.38;
  color += pow(max(dot(reflect(-normalize(vec3(0.7, 0.3, 0.6)), n), -rd), 0.0), 12.0) * vec3(0.2, 0.17, 0.2);
  color = mix(color, vec3(0.97, 0.97, 1.0), rim * 0.55);

  // The lines where the eyelids and the lips meet.
  vec3 e = vec3(abs(q.x) - 0.135, q.y - 0.575, q.z);
  float mouth = smoothstep(0.005, 0.001, abs(q.y - 0.3115 - q.x * q.x * 1.1)) * smoothstep(0.085, 0.05, abs(q.x)) * step(0.3, q.z);
  float lash = smoothstep(0.0075, 0.002, abs(e.y - e.x * e.x * 3.2)) * smoothstep(0.076, 0.055, abs(e.x)) * step(0.2, e.z);
  color = mix(color, vec3(0.25, 0.27, 0.52), max(lash * 0.65, mouth * 0.45));

  // A warm light under the skin at the chosen place.
  float close = exp(-dot(p - spot, p - spot) * 9.0);
  color = mix(color, mix(main_, vec3(1.0), 0.12), close * focus_ * 0.85);
  color += close * close * focus_ * 0.18;

  // Fades into the light at the bottom rather than being cut off.
  cover *= smoothstep(-1.62, -1.12, p.y);
  gl_FragColor = vec4(min(color, 1.0) * cover, cover);
}`;

type Color = [number, number, number];
const rgb = (hex: string) => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255) as Color;

interface FigureProps {
  score: number; // How good the mood is, 1 to 10: sets colour and posture.
  zoom?: number;
  lift?: number; // Height the camera looks at: 0 is the neck.
  focus?: Point | null; // Where to glow.
  glow?: number; // How strong that glow is, 0 to 1.
  className?: string;
  children?: ReactNode; // Elements with data-at="x,y,z" follow that point.
}

// A calm pearl figure that breathes, looks towards the pointer, and bows its
// head when things are hard. Decoration only: say the same in words.
export default function Figure({ score, zoom = 1, lift = -0.2, focus = null, glow = 0.4, className = '', children }: FigureProps) {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const target = useRef({ score, zoom, lift, focus, glow });
  target.current = { score, zoom, lift, focus, glow };
  const redraw = useRef(() => {});

  useEffect(() => {
    const start = target.current;
    const now = { x: 0, y: 0, bow: 0, zoom: start.zoom * 0.9, lift: start.lift, focus: 0, spot: start.focus ?? HEART };
    let color: Color | null = null;
    const pointer = { x: 0, y: 0 };
    const follow = (e: PointerEvent) => {
      pointer.x = (e.clientX / window.innerWidth - 0.5) * 2;
      pointer.y = (0.5 - e.clientY / window.innerHeight) * 2;
    };
    window.addEventListener('pointermove', follow, { passive: true });

    const shader = runShader(canvas.current!, {
      fragment: FRAGMENT,
      scale: 0.75,
      uniforms: (time, delta) => {
        const { score, zoom, lift, focus, glow } = target.current;
        const toward = (from: number, to: number, speed = 2.4) => from + (to - from) * (1 - Math.exp(-delta * speed));
        now.x = toward(now.x, pointer.x * 0.42 + Math.sin(time * 0.25) * 0.06);
        now.y = toward(now.y, pointer.y * 0.14);
        now.bow = toward(now.bow, ((10 - score) / 9) * 0.34 - 0.06, 1.6);
        now.zoom = toward(now.zoom, zoom);
        now.lift = toward(now.lift, lift);
        now.focus = toward(now.focus, glow, 4);
        now.spot = now.spot.map((n, i) => toward(n, (focus ?? HEART)[i], 5)) as Point;
        const goal = rgb(scoreColor(score));
        color = color ? (color.map((c, i) => toward(c, goal[i])) as Color) : goal;

        // The same view as in the shader, so that buttons stay on the figure.
        const { clientWidth: w, clientHeight: h } = box.current!;
        const half = Math.min(w * 1.3, h) / 2;
        for (const item of box.current!.querySelectorAll<HTMLElement>('[data-at]')) {
          const [x, y, z] = item.dataset.at!.split(',').map(Number);
          const k = Math.min(1, Math.max(0, (y + 0.42) / 0.58));
          const turned = { x: x + (now.x * k) * (z + 0.1), y: y - (now.bow - now.y) * k * (z + 0.1) };
          const scale = (3.1 * now.zoom * half) / (6 - z);
          item.style.transform = `translate(${w / 2 + turned.x * scale}px, ${h / 2 - (turned.y - now.lift) * scale}px)`;
        }
        return {
          turn: [now.x, now.y], bow: now.bow, breath: Math.sin(time * 1.1), zoom: now.zoom, lift: now.lift,
          focus_: now.focus, spot: now.spot, main_: color,
        };
      },
    });
    redraw.current = shader.redraw;
    return () => {
      window.removeEventListener('pointermove', follow);
      shader.stop();
    };
  }, []);

  useEffect(() => redraw.current(), [score, zoom, lift, focus, glow]);

  return (
    <div ref={box} className={`figure ${className}`}>
      <canvas ref={canvas} aria-hidden="true" />
      {children}
    </div>
  );
}
