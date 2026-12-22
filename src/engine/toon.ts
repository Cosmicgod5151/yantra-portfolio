// One material for every building: three clean tones per shape and one crisp shadow.
// No lighting model. The tone comes from which way a face points, the colour from palette.ts.
// Shadow never invents a colour either: it moves a face one tone down, the way a poster artist
// repeats an ink. A shaded top gets the front's tone, a shaded front gets the dark side's.
import * as THREE from "three";
import type { V3 } from "./contract";
import { LIT, PAINTS, TONES_PER_PAINT as N, fillTones, mood, paintIndex, type Mood } from "./palette";
import { lerp, smooth } from "./math";

const COUNT = PAINTS.length * N;

/** Shared by everything in the world. Changed once per frame by setTime and the shadow pass. */
export const shared = {
  uTones: { value: new Float32Array(COUNT * 3) },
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
 * The light crosses the sky once, like the sun and then the moon over a sundial. At dusk it is almost
 * on the horizon and rakes along the walls from the left, so every ledge throws a long shadow.
 * Around midnight it stands high. At dawn it is low again, on the other side.
 */
const DUSK_LIGHT = { around: -60, up: 12.5 }, DAWN_LIGHT = { around: 56, up: 15 };
export function lightAt(time: number, out = new THREE.Vector3()) {
  const t = time + 0.15 * Math.sin(Math.PI * time);
  const around = lerp(DUSK_LIGHT.around, DAWN_LIGHT.around, t) * (Math.PI / 180);
  const up = lerp(lerp(DUSK_LIGHT.up, DAWN_LIGHT.up, t), 42, smooth(0, 0.34, time) * (1 - smooth(0.7, 1, time))) * (Math.PI / 180);
  return out.set(Math.sin(around) * Math.cos(up), Math.sin(up), Math.cos(around) * Math.cos(up)).normalize();
}
let lastTime = -1;
export function setTime(time: number): Mood {
  const m = mood(time);
  if (time === lastTime) return m;
  lastTime = time;
  const tones = shared.uTones.value;
  fillTones(tones, m);
  lightAt(time, shared.uLight.value);
  // The dark side is always the one away from the light: swap sides as the light crosses over.
  const right = smooth(-0.25, 0.25, shared.uLight.value.x);
  for (let p = 0; p < PAINTS.length; p++) for (let c = 0; c < 3; c++) {
    const dark = tones[(p * N + 4) * 3 + c], lit = tones[(p * N + 3) * 3 + c];
    tones[(p * N + 2) * 3 + c] = lerp(dark, lit, right);
    tones[(p * N + 3) * 3 + c] = lerp(lit, dark, right);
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
  // Nine looks spread over exactly the patch of shadow map this pixel covers, so the edge is one clean
  // pixel wide on a wall and on ground seen almost from the side. The depth follows the surface.
  vec3 dx = dFdx(p), dy = dFdy(p);
  dx *= max(1., 1.3 * uShadowTexel / max(length(dx.xy), 1e-7));
  dy *= max(1., 1.3 * uShadowTexel / max(length(dy.xy), 1e-7));
  float s = 0.;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) s += texture(uShadowMap, p + (dx * float(x) + dy * float(y)) / 3.);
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
uniform vec3 uLight;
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
  // Lift the lookup off the surface, more where the light only grazes it.
  float graze = max(dot(vN, uLight), .12);
  vS = uShadowMatrix * vec4(w.xyz + vN * uShadowBias * (1.2 + 1.6 * sqrt(1. - graze * graze) / graze), 1.);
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
  int p = vPaint * ${N}; // top, front, right side, left side, dark
  float top = edge(n.y - .62), under = edge(-n.y - .62);
  vec3 side = mix(uTones[p + 3], uTones[p + 2], edge(n.x)), dark = uTones[p + 4];
  vec3 c = mix(uTones[p + 1], side, edge(abs(n.x) - abs(n.z) - .02));
  c = mix(c, uTones[p], top);
  c = mix(c, dark, under);
  bool lamp = ${LIT.map((p) => `vPaint == ${paintIndex(p)}`).join(" || ")};
  if (!lamp) {
    float facing = smoothstep(.02, .1, dot(n, uLight));
    c = mix(c, mix(dark, uTones[p + 1], top), facing * (1. - lightReach(vS)));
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
  private box = new THREE.Box3();
  private at = new THREE.Vector3();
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

  /**
   * Covers every point given and nothing more, so the whole map is spent on what is on screen.
   * Its two sides are measured apart: a low light sees the world long and flat.
   */
  render(gl: THREE.WebGLRenderer, scene: THREE.Scene, cover: V3[]) {
    if (!this.target || !cover.length) return;
    const { camera, box, at } = this, light = shared.uLight.value, size = this.target.width;
    camera.up.set(0, 1, 0);
    camera.position.set(0, 0, 0);
    camera.lookAt(at.copy(light).negate());
    camera.updateMatrixWorld();
    box.makeEmpty();
    for (const p of cover) box.expandByPoint(at.set(...p).applyMatrix4(camera.matrixWorldInverse));
    // Whole steps, so edges never shimmer when the view moves.
    const x = (box.max.x - box.min.x) / (size - 4), y = (box.max.y - box.min.y) / (size - 4);
    camera.left = Math.floor(box.min.x / x) * x - x;
    camera.right = camera.left + x * size;
    camera.bottom = Math.floor(box.min.y / y) * y - y;
    camera.top = camera.bottom + y * size;
    // Anything between the light and the picture may throw a shadow into it.
    camera.near = -box.max.z - 340;
    camera.far = -box.min.z + 20;
    camera.updateProjectionMatrix();
    shared.uShadowBias.value = Math.max(x, y);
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
