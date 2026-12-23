// One material for every building: three clean tones per shape and one crisp shadow.
// No lighting model. The tone comes from which way a face points, the colour from palette.ts.
import * as THREE from "three";
import { GLOWS, LIT, PAINTS, SHADOW, blend, fillTones, mood, paintIndex, type Mood } from "./palette";
import { lerp, smooth } from "./math";

const COUNT = PAINTS.length * 4;

/** Shared by everything in the world. Changed once per frame by setTime and the shadow pass. */
export const shared = {
  uTones: { value: new Float32Array(COUNT * 3) },
  uShadowTo: { value: new THREE.Vector3() },
  uShadowAmount: { value: 0.4 },
  /** 0 by day, 1 at night. */
  uNight: { value: 0 },
  /** Points towards the light. */
  uLight: { value: new THREE.Vector3(-0.5, 0.7, 0.5).normalize() },
  uShadowMap: { value: null as THREE.DepthTexture | null },
  uShadowMatrix: { value: new THREE.Matrix4() },
  uShadowTexel: { value: 1 / 2048 },
  uShadowBias: { value: 0.05 },
  /** The horizon in pixels from the bottom of the picture. Floor stops there and the sky begins. */
  uHorizonPx: { value: 0 },
};

/**
 * The light crosses the sky once, behind the buildings: it sets on the left at dusk, passes high as the
 * moon, and rises on the right at dawn. So shadows always fall towards us and sweep like a sundial's.
 */
export function lightAt(time: number, out = new THREE.Vector3()) {
  const around = lerp(-38, 22, time) * (Math.PI / 180);
  const up = lerp(lerp(28.5, 30, time), 48, smooth(0, 0.3, time) * (1 - smooth(0.7, 1, time))) * (Math.PI / 180);
  return out.set(Math.sin(around) * Math.cos(up), Math.sin(up), -Math.cos(around) * Math.cos(up)).normalize();
}

/**
 * A station can turn the light itself while the marble is there: once the marble is the sun, shadows must fall
 * away from it. Set lamp[slug] when the scene mounts and delete it when it unmounts. It gets the direction towards
 * the light and may change it; it runs every frame, so it must leave the light alone when the marble is elsewhere.
 */
export const lamp: Record<string, (light: THREE.Vector3) => void> = {};

let lastTime = -1;
export function setTime(time: number): Mood {
  const m = mood(time);
  const held = Object.values(lamp);
  if (time === lastTime && !held.length) return m;
  lastTime = held.length ? -1 : time;
  const tones = shared.uTones.value;
  fillTones(tones, m);
  lightAt(time, shared.uLight.value);
  for (const turn of held) turn(shared.uLight.value);
  // The darker side is always the one away from the light: swap sides as the light crosses over.
  const right = smooth(-0.25, 0.25, shared.uLight.value.x);
  for (let p = 0; p < PAINTS.length; p++) for (let c = 0; c < 3; c++) {
    const side = (p * 4 + 2) * 3 + c, far = (p * 4 + 3) * 3 + c, a = tones[side], b = tones[far];
    tones[side] = lerp(a, b, right);
    tones[far] = lerp(b, a, right);
  }
  shared.uShadowTo.value.set(...blend(m, SHADOW.dusk.to, SHADOW.night.to, SHADOW.dawn.to));
  shared.uNight.value = m.night;
  shared.uShadowAmount.value = SHADOW.dusk.amount * m.dusk + SHADOW.night.amount * m.night + SHADOW.dawn.amount * m.dawn;
  return m;
}

/** The shadow lookup, for any material that should catch the one shadow. Returns 1 in light, 0 in shadow. */
export const SHADOW_GLSL = /* glsl */ `
uniform sampler2DShadow uShadowMap;
uniform float uShadowTexel;
float lightReach(vec4 at) {
  vec3 p = at.xyz / at.w;
  if (p.x <= 0. || p.y <= 0. || p.x >= 1. || p.y >= 1. || p.z >= 1.) return 1.;
  float s = 0.;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++)
    s += texture(uShadowMap, vec3(p.xy + vec2(x, y) * 1.4 * uShadowTexel, p.z));
  s /= 9.;
  float w = clamp(fwidth(s) * .75, .02, .5);
  return smoothstep(.5 - w, .5 + w, s);
}`;

export const toon = new THREE.ShaderMaterial({
  glslVersion: THREE.GLSL3,
  uniforms: shared,
  vertexShader: /* glsl */ `
in float paint;
uniform mat4 uShadowMatrix;
uniform float uShadowBias;
out vec3 vN;
out vec4 vS;
flat out int vPaint;
void main() {
  mat4 m = modelMatrix;
  #ifdef USE_INSTANCING
  m = modelMatrix * instanceMatrix;
  #endif
  vec4 w = m * vec4(position, 1.);
  mat3 turn = mat3(m);
  #ifdef PIECES
  // Pieces can be stretched, so their normals need straightening.
  turn = mat3(m[0].xyz / max(dot(m[0].xyz, m[0].xyz), 1e-8), m[1].xyz / max(dot(m[1].xyz, m[1].xyz), 1e-8), m[2].xyz / max(dot(m[2].xyz, m[2].xyz), 1e-8));
  #endif
  vN = normalize(turn * normal + vec3(0., 1e-9, 0.));
  vS = uShadowMatrix * vec4(w.xyz + vN * uShadowBias, 1.);
  vPaint = int(paint + .5);
  gl_Position = projectionMatrix * viewMatrix * w;
}`,
  fragmentShader: /* glsl */ `
uniform vec3 uTones[${COUNT}];
uniform vec3 uShadowTo;
uniform float uShadowAmount;
uniform vec3 uLight;
uniform float uHorizonPx, uNight;
${SHADOW_GLSL}
in vec3 vN;
in vec4 vS;
flat in int vPaint;
out vec4 color;
float edge(float v) { float w = fwidth(v) * .7 + 1e-5; return smoothstep(-w, w, v); }
void main() {
  vec3 n = normalize(vN);
  // Flat ground ends at the horizon. Its cliffs do not.
  if (vPaint == ${paintIndex("floor")} && n.y > .5 && gl_FragCoord.y > uHorizonPx) discard;
  int p = vPaint * 4;
  vec3 side = mix(uTones[p + 3], uTones[p + 2], edge(n.x));
  vec3 c = mix(uTones[p + 1], side, edge(abs(n.x) - abs(n.z) - .02));
  c = mix(c, uTones[p], edge(n.y - .62));
  c = mix(c, uTones[p + 2], edge(-n.y - .62));
  bool lamp = ${LIT.map((p) => `vPaint == ${paintIndex(p)}`).join(" || ")};
  if (!lamp) {
    float facing = smoothstep(.02, .1, dot(n, uLight));
    if (${GLOWS.map((p) => `vPaint == ${paintIndex(p)}`).join(" || ")}) facing *= 1. - uNight;
    c = mix(c, uShadowTo, uShadowAmount * facing * (1. - lightReach(vS)));
  }
  color = vec4(c, 1.);
}`,
});

/** Things on this layer throw a shadow. */
export const CASTS = 1;

/** Draws the world once from the light, so the toon material knows what is in shadow. */
export class ShadowPass {
  readonly camera = new THREE.OrthographicCamera();
  private target: THREE.WebGLRenderTarget | null = null;
  private material = new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    colorWrite: false,
    vertexShader: `void main() {
      #ifdef USE_INSTANCING
      gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.);
      #else
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      #endif
    }`,
    fragmentShader: `void main() { gl_FragColor = vec4(1.); }`,
  });
  constructor() { this.camera.layers.set(CASTS); this.camera.matrixAutoUpdate = true; }

  resize(size: number) {
    if (this.target?.width === size) return;
    this.dispose();
    const depth = new THREE.DepthTexture(size, size, THREE.UnsignedIntType);
    depth.compareFunction = THREE.LessEqualCompare;
    depth.minFilter = depth.magFilter = THREE.LinearFilter;
    this.target = new THREE.WebGLRenderTarget(size, size, { depthTexture: depth, format: THREE.RedFormat, generateMipmaps: false });
    shared.uShadowMap.value = depth;
    shared.uShadowTexel.value = 1 / size;
  }

  /** Covers a circle around a point. Moves in whole steps so edges never shimmer. */
  render(gl: THREE.WebGLRenderer, scene: THREE.Scene, centre: THREE.Vector3, radius: number) {
    if (!this.target) return;
    const { camera } = this, light = shared.uLight.value, reach = radius * 3;
    camera.left = camera.bottom = -radius;
    camera.right = camera.top = radius;
    camera.near = 0.1;
    camera.far = reach * 2;
    camera.up.set(0, 1, 0);
    camera.position.copy(centre).addScaledVector(light, reach);
    camera.lookAt(centre);
    camera.updateMatrixWorld();
    const step = (radius * 2) / this.target.width, v = new THREE.Vector3().copy(centre).applyMatrix4(camera.matrixWorldInverse);
    const back = new THREE.Vector3((v.x % step), (v.y % step), 0).transformDirection(camera.matrixWorld);
    camera.position.addScaledVector(back, Math.hypot(v.x % step, v.y % step));
    camera.updateMatrixWorld();
    camera.updateProjectionMatrix();
    shared.uShadowBias.value = step * 2.2;
    shared.uShadowMatrix.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1)
      .multiply(camera.projectionMatrix).multiply(camera.matrixWorldInverse);

    const { overrideMaterial, background } = scene, before = gl.getRenderTarget();
    scene.overrideMaterial = this.material;
    scene.background = null;
    gl.setRenderTarget(this.target);
    gl.clear(true, true, false);
    gl.render(scene, camera);
    gl.setRenderTarget(before);
    scene.overrideMaterial = overrideMaterial;
    scene.background = background;
  }
  dispose() { this.target?.depthTexture?.dispose(); this.target?.dispose(); this.target = null; }
}
