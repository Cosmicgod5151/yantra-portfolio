// One material for every building: a few flat tones per shape and one crisp shadow.
// No lighting model. The tone comes from which way a face points, the colour from palette.ts.
import * as THREE from "three";
import { LIT, PAINTS, TONE_COUNT, fillTones, mood, paintIndex, type Mood } from "./palette";
import { lerp, smooth } from "./math";

const COUNT = PAINTS.length * TONE_COUNT;

/** Shared by everything in the world. Changed once per frame by setTime and the shadow pass. */
export const shared = {
  /** For every paint: top, front, right side, left side, shaded top. */
  uTones: { value: new Float32Array(COUNT * 3) },
  /** Points towards the light. */
  uLight: { value: new THREE.Vector3(0.1, 0.4, -0.9).normalize() },
  uShadowMap: { value: null as THREE.DepthTexture | null },
  uShadowMatrix: { value: new THREE.Matrix4() },
  uShadowTexel: { value: 1 / 2048 },
  uShadowBias: { value: 0.05 },
  /** The horizon in pixels from the bottom of the picture. Floor stops there and the sky begins. */
  uHorizonPx: { value: 0 },
};

/**
 * The light stands behind the world and crosses it once, like the sun and then the moon over a sundial:
 * from the right at dusk to the left at dawn, low at both ends. So every shadow falls towards us.
 */
export function lightAt(time: number, out = new THREE.Vector3()) {
  const q = typeof location === "undefined" ? null : new URLSearchParams(location.search), n = (k: string, d: number) => Number(q?.get(k) ?? d); // DEBUG
  const around = lerp(n("a0", 4), n("a1", -32), time) * (Math.PI / 180);
  const up = lerp(n("e0", 25), n("e1", 31), smooth(0, 0.3, time) * (1 - smooth(0.7, 1, time))) * (Math.PI / 180);
  return out.set(Math.sin(around) * Math.cos(up), Math.sin(up), -Math.cos(around) * Math.cos(up)).normalize();
}

let lastTime = -1;
export function setTime(time: number): Mood {
  const m = mood(time);
  if (time === lastTime) return m;
  lastTime = time;
  const tones = shared.uTones.value;
  fillTones(tones, m);
  lightAt(time, shared.uLight.value);
  // The palette lists the lit side, then the dark side. The lit one is on the right at dusk. By night the light has crossed over.
  const left = smooth(0.12, 0.3, time);
  for (let p = 0; p < PAINTS.length; p++) for (let c = 0; c < 3; c++) {
    const right = (p * TONE_COUNT + 2) * 3 + c, other = right + 3, lit = tones[right], dark = tones[other];
    tones[right] = lerp(lit, dark, left);
    tones[other] = lerp(dark, lit, left);
  }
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
  vN = normalize(mat3(m) * normal);
  // Look a little further out from upright faces: the low light only grazes them.
  vS = uShadowMatrix * vec4(w.xyz + vN * max(uShadowBias, .3 * step(.6, abs(vN.x))), 1.);
  vPaint = int(paint + .5);
  gl_Position = projectionMatrix * viewMatrix * w;
}`,
  fragmentShader: /* glsl */ `
uniform vec3 uTones[${COUNT}];
uniform vec3 uLight;
uniform float uHorizonPx;
${SHADOW_GLSL}
in vec3 vN;
in vec4 vS;
flat in int vPaint;
out vec4 color;
float edge(float v) { float w = fwidth(v) * .7 + 1e-5; return smoothstep(-w, w, v); }
void main() {
  if (vPaint == ${paintIndex("floor")} && gl_FragCoord.y > uHorizonPx) discard;
  vec3 n = normalize(vN);
  int p = vPaint * ${TONE_COUNT};
  float right = edge(n.x), aside = edge(abs(n.x) - abs(n.z) - .02), top = edge(n.y - .62);
  vec3 c = mix(uTones[p + 1], mix(uTones[p + 3], uTones[p + 2], right), aside);
  c = mix(c, uTones[p], top);
  c = mix(c, min(uTones[p + 2], uTones[p + 3]), edge(-n.y - .62));
  bool lamp = ${LIT.map((p) => `vPaint == ${paintIndex(p)}`).join(" || ")};
  if (!lamp) {
    // In the shadow a top has its own tone, and a lit side turns dark.
    float facing = smoothstep(.02, .06, dot(n, uLight));
    c = mix(c, mix(min(uTones[p + 2], uTones[p + 3]), uTones[p + 4], top), facing * (1. - lightReach(vS)));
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
