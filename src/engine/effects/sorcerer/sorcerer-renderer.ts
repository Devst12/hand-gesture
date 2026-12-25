import {
  AdditiveBlending,
  Mesh,
  OrthographicCamera,
  PlaneGeometry,
  Scene,
  ShaderMaterial,
  Vector2,
  WebGLRenderer,
} from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import type { SorcererSnapshot } from "./sorcerer-mode";

const vertexShader = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const runeShader = `
  uniform float uTime;
  varying vec2 vUv;
  void main() {
    vec2 p = (vUv - 0.5) * 2.0;
    float r = length(p);
    float a = atan(p.y, p.x) + uTime * 0.3;
    float outer = 1.0 - smoothstep(0.94, 1.0, abs(r - 0.91));
    float inner = 1.0 - smoothstep(0.88, 0.96, abs(r - 0.69));
    float spokes = pow(max(0.0, cos(a * 8.0)), 16.0) * (1.0 - smoothstep(0.72, 0.9, r));
    float runes = pow(max(0.0, cos(a * 6.0 + sin(r * 24.0) * 0.25)), 24.0) * (1.0 - smoothstep(0.58, 0.67, r)) * smoothstep(0.3, 0.4, r);
    float alpha = max(max(outer, inner), max(spokes, runes) * 0.72);
    vec3 gold = mix(vec3(0.38, 0.17, 0.02), vec3(1.0, 0.78, 0.26), clamp(0.5 + 0.5 * sin(a * 3.0 + uTime), 0.0, 1.0));
    gl_FragColor = vec4(gold, alpha * 0.92);
  }
`;

const shieldShader = `
  uniform float uTime;
  varying vec2 vUv;
  void main() {
    vec2 p = (vUv - 0.5) * 2.0;
    float a = atan(p.y, p.x) + uTime * 0.12;
    float r = length(p);
    float hexRadius = 0.82 + 0.04 * cos(a * 6.0);
    float edge = 1.0 - smoothstep(0.025, 0.075, abs(r - hexRadius));
    float inner = (1.0 - smoothstep(0.08, 0.9, r)) * 0.19;
    float lines = pow(max(0.0, cos(a * 3.0)), 18.0) * (1.0 - smoothstep(0.25, 0.8, r)) * 0.48;
    float alpha = max(edge, max(inner, lines));
    gl_FragColor = vec4(0.95, 0.72, 0.25, alpha);
  }
`;

const portalShader = `
  uniform float uTime;
  uniform float uAge;
  varying vec2 vUv;
  void main() {
    vec2 p = (vUv - 0.5) * 2.0;
    float r = length(p);
    float a = atan(p.y, p.x);
    float ripple = 0.66 + 0.035 * sin(a * 5.0 + uTime * 2.0) + 0.02 * sin(a * 9.0 - uTime * 3.0);
    float ring = 1.0 - smoothstep(0.045, 0.12, abs(r - ripple));
    float inner = (1.0 - smoothstep(0.05, 0.67, r)) * 0.34;
    float sparks = pow(max(0.0, cos(a * 11.0 + uTime * 1.7)), 22.0) * (1.0 - smoothstep(0.72, 0.98, r));
    float fade = 1.0 - smoothstep(0.72, 1.0, uAge);
    gl_FragColor = vec4(0.33, 0.85, 1.0, max(max(ring, inner), sparks) * fade);
  }
`;

function material(fragmentShader: string, withAge = false): ShaderMaterial {
  return new ShaderMaterial({
    uniforms: { uTime: { value: 0 }, ...(withAge ? { uAge: { value: 0 } } : {}) },
    vertexShader,
    fragmentShader,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    blending: AdditiveBlending,
    toneMapped: false,
  });
}

export class SorcererRenderer {
  private readonly renderer: WebGLRenderer;
  private readonly composer: EffectComposer;
  private readonly renderPass: RenderPass;
  private readonly bloomPass: UnrealBloomPass;
  private readonly outputPass: OutputPass;
  private readonly scene = new Scene();
  private readonly camera = new OrthographicCamera(0, 1, 1, 0, 0.1, 20);
  private readonly geometry = new PlaneGeometry(1, 1);
  private readonly runeMaterial = material(runeShader);
  private readonly shieldMaterial = material(shieldShader);
  private readonly portalMaterial = material(portalShader, true);
  private readonly runes: Mesh[] = [];
  private readonly shield = new Mesh(this.geometry, this.shieldMaterial);
  private readonly portal = new Mesh(this.geometry, this.portalMaterial);
  private width = 0;
  private height = 0;
  private disposed = false;

  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new WebGLRenderer({ canvas, alpha: true, antialias: false, powerPreference: "low-power" });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.35));
    this.renderer.setClearColor(0x000000, 1);
    this.camera.position.z = 10;
    this.shield.position.z = 0.1;
    this.portal.position.z = 0.2;
    this.shield.visible = false;
    this.portal.visible = false;
    this.scene.add(this.shield, this.portal);
    for (let index = 0; index < 2; index += 1) {
      const rune = new Mesh(this.geometry, this.runeMaterial);
      rune.position.z = 0.15;
      rune.visible = false;
      this.runes.push(rune);
      this.scene.add(rune);
    }
    this.composer = new EffectComposer(this.renderer);
    this.renderPass = new RenderPass(this.scene, this.camera);
    this.bloomPass = new UnrealBloomPass(new Vector2(1, 1), 0.72, 0.42, 0.1);
    this.outputPass = new OutputPass();
    this.composer.addPass(this.renderPass);
    this.composer.addPass(this.bloomPass);
    this.composer.addPass(this.outputPass);
  }

  render(state: SorcererSnapshot, width: number, height: number, timestampMs: number): void {
    if (this.disposed || width <= 0 || height <= 0) return;
    if (width !== this.width || height !== this.height) {
      this.width = width;
      this.height = height;
      this.renderer.setSize(width, height, false);
      this.composer.setSize(width, height);
      this.camera.right = width;
      this.camera.top = height;
      this.camera.updateProjectionMatrix();
    }
    this.runeMaterial.uniforms.uTime!.value = timestampMs / 1000;
    this.shieldMaterial.uniforms.uTime!.value = timestampMs / 1000;
    this.portalMaterial.uniforms.uTime!.value = timestampMs / 1000;

    state.runes.forEach((rune, index) => {
      const mesh = this.runes[index];
      if (!mesh) return;
      mesh.visible = true;
      mesh.position.set(rune.x * width, (1 - rune.y) * height, 0.15);
      const size = Math.max(52, rune.radius * Math.min(width, height) * 2);
      mesh.scale.set(size, size, 1);
      mesh.rotation.z = rune.rotation + rune.tilt;
    });
    for (let index = state.runes.length; index < this.runes.length; index += 1) {
      const mesh = this.runes[index];
      if (mesh) mesh.visible = false;
    }

    if (state.shield) {
      const effect = state.shield;
      this.shield.visible = true;
      this.shield.position.set(effect.x * width, (1 - effect.y) * height, 0.1);
      const size = Math.max(170, effect.radius * Math.min(width, height) * 2.2);
      this.shield.scale.set(size * 1.22, size, 1);
      this.shield.rotation.z = effect.rotation;
    } else this.shield.visible = false;

    if (state.portal) {
      const effect = state.portal;
      this.portal.visible = true;
      this.portal.position.set(effect.x * width, (1 - effect.y) * height, 0.2);
      const size = Math.max(100, effect.radius * Math.min(width, height) * 2);
      this.portal.scale.set(size, size, 1);
      this.portal.rotation.z = effect.rotation + effect.age * Math.PI * 1.3;
      this.portalMaterial.uniforms.uAge!.value = effect.age;
    } else this.portal.visible = false;
    this.composer.render();
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.composer.dispose();
    this.renderPass.dispose();
    this.bloomPass.dispose();
    this.outputPass.dispose();
    this.geometry.dispose();
    this.runeMaterial.dispose();
    this.shieldMaterial.dispose();
    this.portalMaterial.dispose();
    this.renderer.dispose();
  }
}
