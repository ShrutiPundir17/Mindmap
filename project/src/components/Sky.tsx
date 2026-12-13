import { useEffect, useRef } from 'react';
import { scoreColor } from '../lib/moods';
import { NOISE, runShader } from '../lib/shader';

const FRAGMENT = `
precision highp float;
uniform vec2 size, pointer;
uniform float time, arrival;
uniform vec3 tint;
${NOISE}
void main() {
  vec2 uv = gl_FragCoord.xy / size;
  vec2 p = (gl_FragCoord.xy - size * 0.5) / size.y;
  float t = time * 0.05;

  // Slow liquid folds, bent through one another.
  vec2 q = p * 0.55 + pointer * 0.04;
  float fold = noise(vec3(q * 1.25, t));
  vec2 r = q + vec2(fold, noise(vec3(q * 0.8 + 4.0, t * 0.8))) * 0.45;
  float a = noise(vec3(r * 1.1, t * 1.2 + 3.0));
  float b = noise(vec3(r.yx * vec2(1.5, 0.8) + 8.0, t));
  float c = noise(vec3(r * vec2(0.7, 1.4) - 5.0, t * 1.1));
  vec3 color = mix(vec3(0.59, 0.73, 0.96), vec3(0.73, 0.73, 0.96), smoothstep(-0.45, 0.45, a));
  color = mix(color, vec3(0.83, 0.75, 0.95), smoothstep(-0.1, 0.6, c) * 0.9);
  color = mix(color, tint, smoothstep(-0.2, 0.8, fold) * 0.5);
  color = mix(color, vec3(0.95, 0.9, 0.95), smoothstep(-0.12, 0.5, b) * 0.95);

  // Bubbles drifting up, some nearer than others.
  for (int i = 0; i < 16; i++) {
    float k = float(i);
    float seed = fract(sin(k * 91.7) * 4375.5);
    float near = fract(seed * 13.7);
    vec2 at = vec2((fract(seed * 7.3) - 0.5) * size.x / size.y * 1.1 + sin(t * 4.0 + k) * 0.03, fract(seed * 3.1 + t * (0.12 + near * 0.25)) * 1.2 - 0.6);
    at += pointer * near * 0.05;
    float width = 0.003 + near * near * 0.013;
    float d = length(p - at);
    color = mix(color, vec3(1.0), smoothstep(width, width * 0.75, d) * (0.2 + 0.3 * smoothstep(width * 0.4, width, d)));
  }

  // The first time, the world opens out of white light.
  float reach = arrival * 1.6;
  color = mix(vec3(1.0), color, smoothstep(reach, reach - 0.6, length(p)));
  color += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5) - 0.5) / 160.0; // Hides banding.
  gl_FragColor = vec4(color, 1.0);
}`;

let hasArrived = false;

// A pale version of the mood's colour.
const skyColor = (score: number) =>
  [1, 3, 5].map(i => 0.6 + (parseInt(scoreColor(score).slice(i, i + 2), 16) / 255) * 0.4) as [number, number, number];

// The slow liquid light behind every page, tinted by how things have been going.
export default function Sky({ score = 7 }: { score?: number }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const target = useRef(score);
  target.current = score;
  const redraw = useRef(() => {});

  useEffect(() => {
    let tint = skyColor(target.current);
    let arrival = hasArrived ? 1 : 0;
    hasArrived = true;
    const pointer = { x: 0, y: 0 };
    const now = { x: 0, y: 0 };
    const follow = (e: PointerEvent) => {
      pointer.x = e.clientX / window.innerWidth - 0.5;
      pointer.y = 0.5 - e.clientY / window.innerHeight;
    };
    window.addEventListener('pointermove', follow, { passive: true });
    const shader = runShader(canvas.current!, {
      fragment: FRAGMENT,
      scale: 0.5,
      uniforms: (_, delta) => {
        const ease = 1 - Math.exp(-delta * 1.2);
        const goal = skyColor(target.current);
        tint = tint.map((c, i) => c + (goal[i] - c) * ease) as typeof tint;
        now.x += (pointer.x - now.x) * ease;
        now.y += (pointer.y - now.y) * ease;
        arrival = Math.min(1, arrival + delta * 0.7);
        return { tint, pointer: [now.x, now.y], arrival: 1 - (1 - arrival) ** 3 };
      },
    });
    redraw.current = shader.redraw;
    return () => {
      window.removeEventListener('pointermove', follow);
      shader.stop();
    };
  }, []);

  useEffect(() => redraw.current(), [score]);

  return <canvas ref={canvas} className="sky" aria-hidden="true" />;
}
