// Fullscreen CVD pass, linear RGB in -> sRGB out. Matrix path (Machado/Vienot) or Brettel two-half-plane path.
export const VERT = /* glsl */ `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

export const FRAG = /* glsl */ `
precision highp float;
uniform sampler2D uTex;
uniform int uMode;        // 0 matrix, 1 brettel
uniform int uKind;        // 0 protan, 1 deutan, 2 tritan (selects the missing cone; used by the Brettel planes)
uniform float uSeverity;  // observer severity (informational; uBlend is the effective mix)
uniform float uBlend;
uniform mat3 uM, uP1, uP2, uRGB2LMS, uLMS2RGB;
uniform vec3 uNsep;
uniform float uSign1;
uniform float uSim;       // CVD cross-fade: 0 = passthrough (view A), 1 = fully simulated
varying vec2 vUv;

vec3 linearToSrgb(vec3 c) {
  c = clamp(c, 0.0, 1.0);
  return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
}
vec3 simulate(vec3 rgb) {
  vec3 full;
  if (uMode == 0) full = uM * rgb;
  else {
    vec3 lms = uRGB2LMS * rgb;
    bool side = sign(dot(lms, uNsep)) == uSign1;
    full = uLMS2RGB * ((side ? uP1 : uP2) * lms);
  }
  return mix(rgb, clamp(full, 0.0, 1.0), uBlend);
}
void main() {
  // clip BEFORE the vision simulation, as core.perception.distance.perceived does: render targets are HDR (a sunlit
  // lit lamp exceeds 1) and no display, view A included, can show more than 1
  vec3 c = clamp(texture2D(uTex, vUv).rgb, 0.0, 1.0);
  if (uSim > 0.0) c = mix(c, simulate(c), uSim);
  gl_FragColor = vec4(linearToSrgb(c), 1.0);
}`;
