export const VERTEX_SHADER = `#version 300 es
in vec2 a_pos;
void main() {
  gl_Position = vec4(a_pos, 0.0, 1.0);
}`;

export const FRAGMENT_SHADER = `#version 300 es
precision mediump float;
uniform vec2 u_res;
uniform float u_time;
uniform float u_intensity;
uniform float u_blur;
uniform float u_grain;
uniform int u_pattern;
uniform vec3 u_base;
uniform vec3 u_c0;
uniform vec3 u_c1;
uniform vec3 u_c2;
uniform vec3 u_c3;
uniform vec3 u_c4;
uniform int u_colorCount;

out vec4 fragColor;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  float a = hash(i);
  float b = hash(i + vec2(1.0, 0.0));
  float c = hash(i + vec2(0.0, 1.0));
  float d = hash(i + vec2(1.0, 1.0));
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(a, b, u.x) + (c - a) * u.y * (1.0 - u.x) + (d - b) * u.x * u.y;
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  mat2 m = mat2(1.6, 1.2, -1.2, 1.6);
  for (int i = 0; i < 4; i++) {
    v += a * noise(p);
    p = m * p;
    a *= 0.5;
  }
  return v;
}

vec3 pickColor(int i) {
  if (i == 0) return u_c0;
  if (i == 1) return u_c1;
  if (i == 2) return u_c2;
  if (i == 3) return u_c3;
  return u_c4;
}

vec3 blendPalette(float t) {
  int n = max(u_colorCount, 1);
  float seg = float(n);
  float x = clamp(t, 0.0, 0.999) * seg;
  int i0 = int(floor(x));
  int i1 = min(i0 + 1, n - 1);
  float f = fract(x);
  return mix(pickColor(i0), pickColor(i1), f);
}

void main() {
  vec2 uv = gl_FragCoord.xy / u_res;
  vec2 p = (uv - 0.5) * vec2(u_res.x / u_res.y, 1.0);
  float t = u_time;
  float blurAmt = mix(0.35, 2.2, u_blur);

  vec2 warp = vec2(
    fbm(p * 1.1 + vec2(t * 0.03, 0.0)),
    fbm(p * 1.2 + vec2(0.0, t * 0.028))
  );
  vec2 q = p + (warp - 0.5) * (1.2 + blurAmt * 0.35);

  float field = 0.0;
  if (u_pattern == 0) {
    float ribbons = sin((q.x + fbm(q * 2.0 + t * 0.05) * 0.8) * 3.2 + t * 0.12);
    field = smoothstep(-0.2, 0.85, ribbons * 0.5 + 0.5 - abs(q.y) * 0.35);
  } else if (u_pattern == 1) {
    float b0 = 1.0 - smoothstep(0.0, 0.85, length(q - vec2(sin(t * 0.11) * 0.35, cos(t * 0.09) * 0.25)));
    float b1 = 1.0 - smoothstep(0.0, 0.75, length(q - vec2(-0.35, sin(t * 0.13) * 0.3)));
    float b2 = 1.0 - smoothstep(0.0, 0.8, length(q - vec2(cos(t * 0.1) * 0.28, 0.32)));
    float b3 = 1.0 - smoothstep(0.0, 0.7, length(q - vec2(0.2, -0.3 + sin(t * 0.08) * 0.22)));
    field = clamp(b0 + b1 + b2 + b3, 0.0, 1.0);
  } else if (u_pattern == 2) {
    float bands = sin((q.y + fbm(q + t * 0.04) * 0.6) * 8.0 - t * 0.35);
    field = smoothstep(0.1, 0.95, bands * 0.5 + 0.5);
  } else if (u_pattern == 3) {
    field = fbm(q * 1.6 + t * 0.02);
    field = pow(field, 1.35);
  } else {
    fragColor = vec4(u_base, 1.0);
    return;
  }

  float tone = clamp(field * u_intensity * 1.25, 0.0, 1.0);
  vec3 col = mix(u_base, blendPalette(tone + fbm(q * 0.7) * 0.25), tone);

  float g = hash(uv * u_res + t) * u_grain;
  col += (g - 0.5) * u_grain * 0.35;

  fragColor = vec4(col, 1.0);
}`;