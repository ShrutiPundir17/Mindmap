// Runs a WebGL fragment shader on a canvas, without a library. It stops while
// out of sight, and draws a still picture for people who prefer less motion.

type Uniform = number | [number, number] | [number, number, number];

interface Options {
  fragment: string;
  scale: number; // Canvas pixels per screen pixel. Lower is faster and softer.
  // Called before each drawing. `delta` is seconds since the last one.
  uniforms: (time: number, delta: number) => Record<string, Uniform>;
}

const VERTEX = 'attribute vec2 a; void main() { gl_Position = vec4(a, 0.0, 1.0); }';

// Simplex noise by Ian McEwan and Stefan Gustavson (MIT licence).
export const NOISE = `
vec4 permute(vec4 x) { return mod(((x * 34.0) + 1.0) * x, 289.0); }
float noise(vec3 v) {
  const vec2 C = vec2(1.0 / 6.0, 1.0 / 3.0);
  vec3 i = floor(v + dot(v, C.yyy));
  vec3 x0 = v - i + dot(i, C.xxx);
  vec3 g = step(x0.yzx, x0.xyz);
  vec3 l = 1.0 - g;
  vec3 i1 = min(g, l.zxy);
  vec3 i2 = max(g, l.zxy);
  vec3 x1 = x0 - i1 + C.xxx;
  vec3 x2 = x0 - i2 + 2.0 * C.xxx;
  vec3 x3 = x0 - 0.5;
  i = mod(i, 289.0);
  vec4 p = permute(permute(permute(i.z + vec4(0.0, i1.z, i2.z, 1.0)) + i.y + vec4(0.0, i1.y, i2.y, 1.0)) + i.x + vec4(0.0, i1.x, i2.x, 1.0));
  vec3 ns = vec3(0.285714285714, -0.928571428571, 0.142857142857);
  vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
  vec4 x_ = floor(j * ns.z);
  vec4 x = x_ * ns.x + ns.yyyy;
  vec4 y = floor(j - 7.0 * x_) * ns.x + ns.yyyy;
  vec4 h = 1.0 - abs(x) - abs(y);
  vec4 b0 = vec4(x.xy, y.xy);
  vec4 b1 = vec4(x.zw, y.zw);
  vec4 s0 = floor(b0) * 2.0 + 1.0;
  vec4 s1 = floor(b1) * 2.0 + 1.0;
  vec4 sh = -step(h, vec4(0.0));
  vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy;
  vec4 a1 = b1.xzyw + s1.xzyw * sh.zzww;
  vec3 p0 = vec3(a0.xy, h.x);
  vec3 p1 = vec3(a0.zw, h.y);
  vec3 p2 = vec3(a1.xy, h.z);
  vec3 p3 = vec3(a1.zw, h.w);
  vec4 norm = 1.79284291400159 - 0.85373472095314 * vec4(dot(p0, p0), dot(p1, p1), dot(p2, p2), dot(p3, p3));
  p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;
  vec4 m = max(0.6 - vec4(dot(x0, x0), dot(x1, x1), dot(x2, x2), dot(x3, x3)), 0.0);
  m = m * m;
  return 42.0 * dot(m * m, vec4(dot(p0, x0), dot(p1, x1), dot(p2, x2), dot(p3, x3)));
}`;

export const prefersStillness = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

// Returns how to redraw a still picture after a change, and how to stop.
export function runShader(canvas: HTMLCanvasElement, { fragment, scale, uniforms }: Options) {
  const nothing = { redraw: () => {}, stop: () => {} };
  const gl = canvas.getContext('webgl', { premultipliedAlpha: true, powerPreference: 'low-power' });
  if (!gl) {
    canvas.classList.add('no-shader'); // Styled as a plain glow instead.
    return nothing; // What is behind the canvas shows instead.
  }

  const program = gl.createProgram()!;
  for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, fragment]] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.error('Shader failed:', gl.getAttachedShaders(program)?.map(shader => gl.getShaderInfoLog(shader)));
    return nothing;
  }
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); // One big triangle.
  gl.enableVertexAttribArray(0);
  gl.bindAttribLocation(program, 0, 'a');
  gl.vertexAttribPointer(gl.getAttribLocation(program, 'a'), 2, gl.FLOAT, false, 0, 0);

  const locations = new Map<string, WebGLUniformLocation | null>();
  const set = (name: string, value: Uniform) => {
    if (!locations.has(name)) locations.set(name, gl.getUniformLocation(program, name));
    const location = locations.get(name)!;
    if (typeof value === 'number') gl.uniform1f(location, value);
    else if (value.length === 2) gl.uniform2f(location, ...value);
    else gl.uniform3f(location, ...value);
  };

  const isStill = prefersStillness();
  let frame = 0;
  let last = 0;
  let time = 20; // Skips the first moments, when the noise is at its plainest.
  let isSeen = true;
  let quality = 1;
  let slowness = 0; // Goes up with late frames and down with timely ones.

  const draw = (delta: number) => {
    time += delta;
    const ratio = Math.min(window.devicePixelRatio || 1, 2) * scale * quality;
    const width = Math.max(1, Math.round(canvas.clientWidth * ratio));
    const height = Math.max(1, Math.round(canvas.clientHeight * ratio));
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
      gl.viewport(0, 0, width, height);
    }
    set('size', [width, height]);
    set('time', time);
    for (const [name, value] of Object.entries(uniforms(time, delta))) set(name, value);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  const loop = (now: number) => {
    frame = requestAnimationFrame(loop);
    if (!isSeen || now - last < 30) return; // About 30 a second is smooth enough, and saves battery.
    const gap = last ? now - last : 0;
    draw(Math.min(gap / 1000, 0.1));
    // A device that cannot keep up gets a softer picture instead of a jerky one.
    slowness = gap > 55 && gap < 500 ? slowness + 1 : Math.max(0, slowness - 0.5);
    if (slowness > 12 && quality > 0.4) {
      quality *= 0.75;
      slowness = 0;
    }
    last = now;
  };

  // A still picture jumps straight to its final state.
  const redraw = () => {
    if (isStill) draw(1000);
  };

  const observer = new IntersectionObserver(([entry]) => {
    isSeen = entry.isIntersecting;
  });
  observer.observe(canvas);
  if (isStill) {
    redraw();
    window.addEventListener('resize', redraw);
  } else {
    frame = requestAnimationFrame(loop);
  }

  return {
    redraw,
    stop: () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener('resize', redraw);
      // Browsers allow only a few of these at once, so hand it back if the
      // canvas is really gone. React's double start in development keeps it.
      setTimeout(() => {
        if (!canvas.isConnected) gl.getExtension('WEBGL_lose_context')?.loseContext();
      });
    },
  };
}
