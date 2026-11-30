// Shared GLSL for the animated nebula background. Used by fx.js (every page, raw WebGL)
// and core.js (home page, inside the Three.js scene) so both draw the exact same sky.
// Stars and clouds are laid out relative to the viewport height, so the picture matches
// at any drawing resolution.

export const NEBULA_VERT = `
attribute vec3 position;
void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

export const NEBULA_FRAG = `
precision mediump float;
uniform vec2 uRes;
uniform float uTime;
uniform vec2 uMouse;
uniform float uScroll;
uniform float uDark;
uniform vec3 uNight, uNightCloud; // the dark sky's base colour and cloud colour, from the theme
uniform vec4 uPortal; // x, y, radius in pixels, strength: a dark round window in the light theme

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
             mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}
float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  mat2 m = mat2(1.6, 1.2, -1.2, 1.6);
  for (int i = 0; i < 5; i++) { v += a * noise(p); p = m * p; a *= 0.5; }
  return v;
}
float stars(vec2 p, float density, float t) {
  vec2 cell = floor(p);
  vec2 f = fract(p) - 0.5;
  float h = hash(cell);
  if (h < density) return 0.0;
  vec2 off = vec2(hash(cell + 3.1), hash(cell + 7.7)) - 0.5;
  float d = length(f - off * 0.7);
  float tw = 0.55 + 0.45 * sin(t * (0.8 + h * 2.5) + h * 40.0);
  return smoothstep(0.09, 0.0, d) * tw * (h - density) / (1.0 - density);
}

void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  float asp = uRes.x / uRes.y;
  vec2 p = (uv - 0.5) * vec2(asp, 1.0);
  vec2 par = uMouse * 0.035;
  float t = uTime * 0.035;
  float s = uScroll * 0.12;

  // domain-warped clouds that slowly flow
  vec2 q = vec2(fbm(p * 1.25 + par + vec2(0.0, t + s)),
                fbm(p * 1.25 - par + vec2(5.2, -t * 0.8 - s)));
  float f = fbm(p * 1.55 + q * 1.9 + vec2(t * 0.6, -t * 0.4));

  vec3 deep = vec3(0.010, 0.014, 0.045);
  vec3 navy = vec3(0.028, 0.046, 0.125);
  vec3 violet = vec3(0.46, 0.24, 0.96);
  vec3 cyan = vec3(0.05, 0.72, 0.92);
  vec3 magenta = vec3(0.82, 0.26, 0.86);

  // fbm sits near 0.5, so stretch its contrast before using it as cloud density
  vec3 col = mix(deep, navy, clamp(uv.y * 0.55 + f * 0.55, 0.0, 1.0));
  col += violet * pow(smoothstep(0.3, 0.8, f), 2.0) * 0.38;
  col += cyan * pow(smoothstep(0.45, 0.8, q.x), 2.5) * 0.22;
  col += magenta * pow(smoothstep(0.35, 0.7, q.y * f * 1.6), 2.0) * 0.14;

  // soft light pools in two corners
  col += violet * 0.13 * smoothstep(1.15, 0.0, length(p - vec2(-0.62 * asp, 0.58)));
  col += cyan * 0.08 * smoothstep(1.0, 0.0, length(p - vec2(0.6 * asp, -0.55)));

  // two star layers with scroll parallax
  vec3 st = vec3(0.78, 0.86, 1.0) * stars(p * 70.0 + vec2(0.0, uScroll * 3.0), 0.975, uTime) * 0.9
          + vec3(0.70, 0.80, 1.0) * stars(p * 140.0 + vec2(0.0, uScroll * 1.5), 0.985, uTime * 1.3) * 0.55;

  // vignette
  float vig = mix(1.0, 0.5, smoothstep(0.35, 1.25, length(p * vec2(0.85, 1.1))));

  // The site's two themes get the same moving sky in their own colours.
  // Dark: black and white only (grey clouds, white stars). Light: white, with the clouds and stars
  // left as the faintest blue-grey trace.
  vec3 luma = vec3(0.2126, 0.7152, 0.0722);
  float cl = dot(col, luma) * vig, sl = dot(st, luma) * vig;
  vec3 night = uNight + uNightCloud * cl + vec3(sl);
  vec3 day = vec3(1.0) - vec3(0.10, 0.075, 0.03) * clamp(cl * 2.2 + sl * 0.6, 0.0, 1.0);
  float win = uPortal.w * (1.0 - smoothstep(uPortal.z * 0.66, uPortal.z, length(gl_FragCoord.xy - uPortal.xy)));
  gl_FragColor = vec4(mix(day, night, max(uDark, win)), 1.0);
}
`;
