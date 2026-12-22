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
  /** The shadow of the whole picture, and a finer one of the part people look at. */
  uShadowMap: { value: null as THREE.DepthTexture | null },
  uShadowMatrix: { value: new THREE.Matrix4() },
  uFineMap: { value: null as THREE.DepthTexture | null },
  uFineMatrix: { value: new THREE.Matrix4() },
  /** Size of one dot of each map: as a fraction of the map, and in world units. */
  uShadowTexel: { value: new THREE.Vector2(1 / 2048, 1 / 2048) },
  uShadowBias: { value: new THREE.Vector2(0.05, 0.05) },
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

/** Finds a point in both shadow maps. For the vertex shader; n is the surface's direction. */
export const SHADOW_AT = /* glsl */ `
uniform mat4 uShadowMatrix, uFineMatrix;
uniform vec2 uShadowBias;
uniform vec3 uLight;
out vec3 vWide, vFine;
void shadowAt(vec3 p, vec3 n) {
  // Lift the lookup off the surface, more where the light only grazes it.
  float graze = max(dot(n, uLight), .12), lift = 1.2 + 1.6 * sqrt(1. - graze * graze) / graze;
  vWide = (uShadowMatrix * vec4(p + n * uShadowBias.x * lift, 1.)).xyz;
  vFine = (uFineMatrix * vec4(p + n * uShadowBias.y * lift, 1.)).xyz;
}`;
/** The shadow lookup, for any material that should catch the one shadow. Returns 1 in light, 0 in shadow. */
export const SHADOW_GLSL = /* glsl */ `
uniform sampler2DShadow uShadowMap, uFineMap;
uniform vec2 uShadowTexel;
in vec3 vWide, vFine;
// Nine looks spread over exactly the patch of map this pixel covers, so the edge is one clean pixel
// wide on a wall and on ground seen almost from the side. The depth follows the surface.
float look(sampler2DShadow map, vec3 p, vec3 dx, vec3 dy, float texel) {
  dx *= max(1., 1.3 * texel / max(length(dx.xy), 1e-7));
  dy *= max(1., 1.3 * texel / max(length(dy.xy), 1e-7));
  float s = 0.;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) s += texture(map, p + (dx * float(x) + dy * float(y)) / 3.);
  return s / 9.;
}
float lightReach() {
  vec3 wx = dFdx(vWide), wy = dFdy(vWide), fx = dFdx(vFine), fy = dFdy(vFine);
  vec2 f = abs(vFine.xy - .5), w = abs(vWide.xy - .5);
  float s = 1.;
  if (max(f.x, f.y) < .499 && vFine.z < 1.) s = look(uFineMap, vFine, fx, fy, uShadowTexel.y);
  else if (max(w.x, w.y) < .5 && vWide.z < 1.) s = look(uShadowMap, vWide, wx, wy, uShadowTexel.x);
  float edge = clamp(fwidth(s) * .75, .02, .5);
  return smoothstep(.5 - edge, .5 + edge, s);
}`;

export const toon = new THREE.ShaderMaterial({
  glslVersion: THREE.GLSL3,
  uniforms: shared,
  vertexShader: /* glsl */ `
in float paint;
${SHADOW_AT}
out vec3 vN;
flat out int vPaint;
void main() {
  mat4 m = modelMatrix;
  #ifdef USE_INSTANCING
  m = modelMatrix * instanceMatrix;
  #endif
  vec4 w = m * vec4(position, 1.);
  vN = normalize(mat3(m) * normal);
  shadowAt(w.xyz, vN);
  vPaint = int(paint + .5);
  gl_Position = projectionMatrix * viewMatrix * w;
}`,
  fragmentShader: /* glsl */ `
uniform vec3 uTones[${COUNT}];
uniform vec3 uLight;
uniform float uHorizonPx;
${SHADOW_GLSL}
in vec3 vN;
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
    c = mix(c, mix(dark, uTones[p + 1], top), facing * (1. - lightReach()));
  }
  color = vec4(c, 1.);
}`,
});

/** Things on this layer throw a shadow. */
export const CASTS = 1;

/** Draws the world from the light, so the toon material knows what is in shadow: once for the whole picture, once closer. */
export class ShadowPass {
  private camera = new THREE.OrthographicCamera();
  private targets: THREE.WebGLRenderTarget[] = [];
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
  constructor() { this.camera.layers.set(CASTS); }

  /** size is the big map's. The fine one needs less, because it covers so much less. */
  resize(size: number) {
    if (this.targets[0]?.width === size) return;
    this.dispose();
    this.targets = [size, Math.min(size, 3072)].map((n) => {
      const depth = new THREE.DepthTexture(n, n, THREE.UnsignedIntType);
      depth.compareFunction = THREE.LessEqualCompare;
      depth.minFilter = depth.magFilter = THREE.LinearFilter;
      return new THREE.WebGLRenderTarget(n, n, { depthTexture: depth, format: THREE.RedFormat, generateMipmaps: false });
    });
    shared.uShadowMap.value = this.targets[0].depthTexture;
    shared.uFineMap.value = this.targets[1].depthTexture;
    shared.uShadowTexel.value.set(1 / this.targets[0].width, 1 / this.targets[1].width);
  }

  /** cover: points the shadow has to reach. fine: the part of them where it has to be sharpest. */
  render(gl: THREE.WebGLRenderer, scene: THREE.Scene, cover: V3[], fine: V3[]) {
    if (!this.targets.length || !cover.length) return;
    const { overrideMaterial, background } = scene, before = gl.getRenderTarget(), bias = shared.uShadowBias.value;
    scene.overrideMaterial = this.material;
    scene.background = null;
    bias.x = this.draw(gl, scene, this.targets[0], cover, shared.uShadowMatrix.value);
    bias.y = this.draw(gl, scene, this.targets[1], fine.length ? fine : cover, shared.uFineMatrix.value);
    gl.setRenderTarget(before);
    scene.overrideMaterial = overrideMaterial;
    scene.background = background;
  }

  /**
   * Covers every point given and nothing more, so the whole map is spent on what is on screen. Its two
   * sides are measured apart: a low light sees the world long and flat. Returns the size of a dot.
   */
  private draw(gl: THREE.WebGLRenderer, scene: THREE.Scene, target: THREE.WebGLRenderTarget, cover: V3[], out: THREE.Matrix4) {
    const { camera, box, at } = this, size = target.width;
    camera.up.set(0, 1, 0);
    camera.position.set(0, 0, 0);
    camera.lookAt(at.copy(shared.uLight.value).negate());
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
    out.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(camera.projectionMatrix).multiply(camera.matrixWorldInverse);
    gl.setRenderTarget(target);
    gl.clear(true, true, false);
    gl.render(scene, camera);
    return Math.max(x, y);
  }
  dispose() { for (const t of this.targets) { t.depthTexture?.dispose(); t.dispose(); } this.targets = []; }
}
