// Two small materials for things that are pure flat colour: strings of light and lines on water.
import * as THREE from "three";
import { rgb } from "@/engine/palette";

/** Plain hex colours, exactly as written, with one see-through amount for all of it. */
export function flat(hex: string, alpha = 1) {
  return new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3, transparent: alpha < 1, depthWrite: alpha >= 1, side: THREE.DoubleSide,
    uniforms: { uColor: { value: new THREE.Vector3(...rgb(hex)) }, uAlpha: { value: alpha } },
    vertexShader: "void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
    fragmentShader: "uniform vec3 uColor; uniform float uAlpha; out vec4 color; void main() { color = vec4(uColor, uAlpha); }",
  });
}
/** Every corner brings its own colour and see-through amount: attribute "tint", four numbers. */
export const tinted = new THREE.ShaderMaterial({
  glslVersion: THREE.GLSL3, transparent: true, depthWrite: false, side: THREE.DoubleSide,
  vertexShader: "in vec4 tint; out vec4 vTint; void main() { vTint = tint; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
  fragmentShader: "in vec4 vTint; out vec4 color; void main() { if (vTint.a < .004) discard; color = vTint; }",
});
