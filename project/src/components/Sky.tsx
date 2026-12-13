import { useEffect, useRef } from 'react';
import { scoreColor } from '../lib/moods';
import { NOISE, runShader } from '../lib/shader';

const FRAGMENT = `
precision highp float;
uniform vec2 size;
uniform float time;
uniform vec3 tint, warm;
${NOISE}
void main() {
  vec2 uv = gl_FragCoord.xy / size;
  vec2 p = (gl_FragCoord.xy - size * 0.5) / size.y;
  float t = time * 0.045;
  vec3 color = mix(vec3(0.022, 0.066, 0.078), vec3(0.028, 0.102, 0.114), uv.y);

  // Curtains of light, kept dim enough to read text on.
  float fold = noise(vec3(p * 0.35, t));
  float a = noise(vec3(p.x * 0.42 + fold * 0.5, p.y * 0.8 - t, t * 1.3));
  float b = noise(vec3(p.x * 0.5 - fold * 0.5 + 5.0, p.y * 0.55 + t, t));
  float veil = pow(1.0 - abs(noise(vec3(p.x * 0.55 + fold, p.y * 0.3, t * 1.6))), 5.0);
  color += tint * smoothstep(-0.35, 0.9, a) * 0.26;
  color += tint * veil * 0.2 * (0.3 + uv.y * 0.7);
  color += tint.bgr * smoothstep(0.0, 0.95, b) * 0.1;
  color = min(color, vec3(0.26));

  // Slow sparks rising.
  for (int i = 0; i < 12; i++) {
    float k = float(i);
    float seed = fract(sin(k * 91.7) * 4375.5);
    vec2 spark = vec2((fract(seed * 7.3) - 0.5) * size.x / size.y * 1.1 + sin(t * 3.0 + k) * 0.05, fract(seed + t * (0.16 + seed * 0.2)) * 1.2 - 0.6);
    float d = length(p - spark);
    color += mix(tint, warm, fract(seed * 3.1)) * 0.00002 / (d * d + 0.00005) * (0.5 + 0.5 * sin(time * 0.6 + k * 2.4)) * 0.8;
  }
  gl_FragColor = vec4(color, 1.0);
}`;

// The mood's colour mixed with the app's own teal, so that the sky stays one sky.
const TEAL = [0.12, 0.6, 0.6];
const skyColor = (score: number) =>
  TEAL.map((teal, i) => teal * 0.55 + (parseInt(scoreColor(score).slice(1 + i * 2, 3 + i * 2), 16) / 255) * 0.45) as [
    number, number, number,
  ];

// The slow night sky behind every page, tinted by how things have been going.
export default function Sky({ score = 6 }: { score?: number }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const target = useRef(score);
  target.current = score;
  const redraw = useRef(() => {});

  useEffect(() => {
    let tint = skyColor(target.current);
    const shader = runShader(canvas.current!, {
      fragment: FRAGMENT,
      scale: 0.5,
      uniforms: (_, delta) => {
        const goal = skyColor(target.current);
        tint = tint.map((c, i) => c + (goal[i] - c) * (1 - Math.exp(-delta * 1.2))) as typeof tint;
        return { tint, warm: [1, 0.62, 0.47] };
      },
    });
    redraw.current = shader.redraw;
    return shader.stop;
  }, []);

  useEffect(() => redraw.current(), [score]);

  return <canvas ref={canvas} className="sky" aria-hidden="true" />;
}
