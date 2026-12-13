import { useEffect, useRef, type CSSProperties } from 'react';
import { scoreColor } from '../lib/moods';
import { NOISE, runShader } from '../lib/shader';

const FRAGMENT = `
precision highp float;
uniform vec2 size;
uniform float time, flow, rough;
uniform vec2 light;
uniform vec3 main_, near_, far_;
${NOISE}
void main() {
  vec2 p = (gl_FragCoord.xy * 2.0 - size) / min(size.x, size.y);
  float len = length(p);
  vec2 dir = p / max(len, 0.001);

  // The outline: a slow swell, pulled into petals when restless.
  float swell = noise(vec3(dir * 0.45, flow * 0.4)) * 0.03;
  float petals = noise(vec3(dir * 0.95, flow * 0.75)) * 0.12;
  float ripples = noise(vec3(dir * 2.1, flow * 1.2)) * 0.04;
  float radius = 0.64 + swell + rough * (petals + ripples);

  vec2 q = p / radius;
  float z = sqrt(max(0.0, 1.0 - dot(q, q)));
  vec3 n = vec3(q, z);
  float rim = 1.0 - z;

  // Silk drifting inside, folded through itself.
  vec3 s = n * (0.33 + rough * 0.37) + vec3(0.0, -flow * 0.07, flow * 0.1);
  float fold = noise(s);
  float a = noise(s * 1.2 + fold * (0.45 + rough * 0.5));
  float b = noise(s * 0.9 - fold * 0.6 + 7.0);
  // Mixed as light rather than as paint, which would turn brown.
  vec3 color = mix(main_ * main_, near_ * near_, smoothstep(-0.5, 0.6, a));
  color = sqrt(mix(color, far_ * far_, smoothstep(-0.25, 0.85, b)));

  color = mix(color, vec3(0.86, 0.87, 1.0), 0.52);

  // A pearl: pale skin, soft shade underneath, and thin bands of colour.
  vec3 sun = normalize(vec3(-0.4 + light.x, 0.65 + light.y, 0.55));
  float day = dot(n, sun) * 0.5 + 0.5;
  float threads = pow(1.0 - abs(noise(s * 1.15 + fold * 0.9)), 4.5);
  color *= mix(vec3(0.7, 0.72, 0.92), vec3(1.08), day);
  color += threads * 0.16;
  vec3 film = 0.5 + 0.5 * cos(6.2832 * (z * 1.2 + vec3(0.0, 0.33, 0.62)) + a * 2.0);
  color = mix(color, film, 0.14 * rim);
  color = mix(color, vec3(1.0), pow(rim, 2.2) * 0.75);
  color += pow(max(dot(reflect(-sun, n), vec3(0.0, 0.0, 1.0)), 0.0), 22.0) * 0.55;

  float edge = smoothstep(radius, radius - 5.0 / min(size.x, size.y), len);
  float away = max(len - radius, 0.0);
  float glow = exp(-away * 7.0) * 0.6 * smoothstep(1.0, 0.7, len);
  gl_FragColor = vec4(mix(mix(main_, vec3(0.9, 0.9, 1.0), 0.55) * glow, min(color, 1.0), edge), mix(glow, 1.0, edge));
}`;

type Color = [number, number, number];
const rgb = (hex: string) => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255) as Color;

interface OrbProps {
  score: number; // How good the mood is, 1 to 10. Sets the colours and how restless it is.
  intensity?: number; // How strong the feeling is, 1 to 10.
  className?: string;
}

// A living picture of a mood: smooth and warm when things are good, cool and
// restless when they are not. Decoration only, so the same must be said in words.
export default function Orb({ score, intensity = 5, className = '' }: OrbProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const target = useRef({ score, intensity });
  target.current = { score, intensity };
  const redraw = useRef(() => {});

  useEffect(() => {
    const now = { rough: 0, flow: 0, x: 0, y: 0, colors: null as Color[] | null };
    const pointer = { x: 0, y: 0 };
    const follow = (e: PointerEvent) => {
      const box = canvas.current!.getBoundingClientRect();
      const clamp = (n: number) => Math.max(-0.6, Math.min(0.6, n));
      pointer.x = clamp((e.clientX - box.left - box.width / 2) / box.width);
      pointer.y = clamp(-(e.clientY - box.top - box.height / 2) / box.height);
    };
    window.addEventListener('pointermove', follow, { passive: true });

    const shader = runShader(canvas.current!, {
      fragment: FRAGMENT,
      scale: 0.8,
      uniforms: (_, delta) => {
        const { score, intensity } = target.current;
        const ease = 1 - Math.exp(-delta * 3.2); // The same speed at any frame rate.
        const toward = (from: number, to: number) => from + (to - from) * ease;
        const rough = ((10 - score) / 9) * (0.3 + 0.07 * intensity);
        now.rough = toward(now.rough, rough);
        now.flow += Math.min(delta, 0.1) * (0.45 + now.rough * 1.3);
        now.x = toward(now.x, pointer.x);
        now.y = toward(now.y, pointer.y);
        const goal = [score, score + 1.6, score - 1.6].map(value => rgb(scoreColor(value)));
        now.colors = now.colors
          ? now.colors.map((color, i) => color.map((c, j) => toward(c, goal[i][j])) as Color)
          : goal;
        const [main_, near_, far_] = now.colors;
        return { rough: now.rough, flow: now.flow + 12, light: [now.x, now.y], main_, near_, far_ };
      },
    });
    redraw.current = shader.redraw;
    return () => {
      window.removeEventListener('pointermove', follow);
      shader.stop();
    };
  }, []);

  useEffect(() => redraw.current(), [score, intensity]);

  return (
    <div className={`orb ${className}`} aria-hidden="true" style={{ '--mood': scoreColor(score) } as CSSProperties}>
      <canvas ref={canvas} />
    </div>
  );
}
