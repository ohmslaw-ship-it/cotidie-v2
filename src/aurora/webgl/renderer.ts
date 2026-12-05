import { FRAGMENT_SHADER, VERTEX_SHADER } from './shader';

export type PatternId = 0 | 1 | 2 | 3 | 4;

const PATTERN_MAP: Record<string, PatternId> = {
  aurora: 0,
  mesh: 1,
  waves: 2,
  nebula: 3,
  off: 4,
};

function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace('#', '');
  const n = parseInt(h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => v / 255) as [
    number,
    number,
    number,
  ];
}

function compile(gl: WebGL2RenderingContext, type: number, src: string): WebGLShader {
  const sh = gl.createShader(type);
  if (!sh) throw new Error('shader');
  gl.shaderSource(sh, src);
  gl.compileShader(sh);
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
    const log = gl.getShaderInfoLog(sh);
    gl.deleteShader(sh);
    throw new Error(log ?? 'compile');
  }
  return sh;
}

export function createWebGLBackgroundRenderer(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext('webgl2', {
    alpha: false,
    antialias: false,
    depth: false,
    stencil: false,
    powerPreference: 'low-power',
  });
  if (!gl) return null;

  const vs = compile(gl, gl.VERTEX_SHADER, VERTEX_SHADER);
  const fs = compile(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
  const prog = gl.createProgram()!;
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    throw new Error(gl.getProgramInfoLog(prog) ?? 'link');
  }
  gl.deleteShader(vs);
  gl.deleteShader(fs);

  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const locPos = gl.getAttribLocation(prog, 'a_pos');
  gl.enableVertexAttribArray(locPos);
  gl.vertexAttribPointer(locPos, 2, gl.FLOAT, false, 0, 0);

  const u = (name: string) => gl.getUniformLocation(prog, name);

  const uniforms = {
    res: u('u_res')!,
    time: u('u_time')!,
    intensity: u('u_intensity')!,
    blur: u('u_blur')!,
    grain: u('u_grain')!,
    pattern: u('u_pattern')!,
    base: u('u_base')!,
    c0: u('u_c0')!,
    c1: u('u_c1')!,
    c2: u('u_c2')!,
    c3: u('u_c3')!,
    c4: u('u_c4')!,
    colorCount: u('u_colorCount')!,
  };

  gl.useProgram(prog);

  let scale = 0.5;

  const resize = () => {
    const dpr = window.devicePixelRatio || 1;
    scale = 0.5;
    const w = Math.max(1, Math.floor(window.innerWidth * dpr * scale));
    const h = Math.max(1, Math.floor(window.innerHeight * dpr * scale));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
      canvas.style.width = '100%';
      canvas.style.height = '100%';
    }
    gl.viewport(0, 0, w, h);
  };

  resize();

  return {
    resize,
    draw(params: {
      time: number;
      pattern: string;
      intensity: number;
      blur: number;
      grain: number;
      base: string;
      colors: string[];
    }) {
      gl.useProgram(prog);
      gl.uniform2f(uniforms.res, canvas.width, canvas.height);
      gl.uniform1f(uniforms.time, params.time);
      gl.uniform1f(uniforms.intensity, params.intensity);
      gl.uniform1f(uniforms.blur, params.blur);
      gl.uniform1f(uniforms.grain, params.grain);
      gl.uniform1i(uniforms.pattern, PATTERN_MAP[params.pattern] ?? 1);

      const cols = params.colors.slice(0, 5);
      while (cols.length < 5) cols.push(cols[cols.length - 1] ?? params.base);
      gl.uniform3fv(uniforms.base, hexToRgb(params.base));
      gl.uniform3fv(uniforms.c0, hexToRgb(cols[0]!));
      gl.uniform3fv(uniforms.c1, hexToRgb(cols[1]!));
      gl.uniform3fv(uniforms.c2, hexToRgb(cols[2]!));
      gl.uniform3fv(uniforms.c3, hexToRgb(cols[3]!));
      gl.uniform3fv(uniforms.c4, hexToRgb(cols[4]!));
      gl.uniform1i(uniforms.colorCount, Math.min(5, params.colors.length || 1));

      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    },
    destroy() {
      gl.deleteProgram(prog);
      gl.deleteBuffer(buf);
    },
  };
}

export type WebGLBackgroundRenderer = NonNullable<ReturnType<typeof createWebGLBackgroundRenderer>>;