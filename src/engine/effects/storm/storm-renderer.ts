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
import type { StormSnapshot } from "./storm-mode";

const vertexShader = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const chargeShader = `
  uniform float uTime;
  uniform float uPower;
  varying vec2 vUv;
  void main() {
    vec2 p = (vUv - 0.5) * 2.0;
    float r = length(p);
    float a = atan(p.y, p.x);
    float edgeRadius = 0.52 + 0.11 * sin(a * 9.0 + uTime * 5.0) + 0.06 * sin(a * 15.0 - uTime * 7.0);
    float bolt = 1.0 - smoothstep(0.04, 0.13, abs(r - edgeRadius));
    float inner = (1.0 - smoothstep(0.03, 0.55, r)) * (0.28 + uPower * 0.42);
    float rays = pow(max(0.0, cos(a * 6.0 + uTime * 1.3)), 20.0) * (1.0 - smoothstep(0.56, 0.98, r));
    float alpha = max(max(bolt, inner), rays) * (0.45 + uPower * 0.55);
    vec3 green = mix(vec3(0.03, 0.28, 0.08), vec3(0.36, 1.0, 0.48), clamp(uPower * 0.6 + bolt * 0.4, 0.0, 1.0));
    gl_FragColor = vec4(green, alpha);
  }
`;

const sealShader = `
  uniform float uTime;
  varying vec2 vUv;
  void main() {
    vec2 p = (vUv - 0.5) * 2.0;
    float r = length(p);
    float a = atan(p.y, p.x) - uTime * 0.35;
    float hexR = 0.82 + 0.035 * cos(a * 6.0);
    float edge = 1.0 - smoothstep(0.025, 0.08, abs(r - hexR));
    float innerHex = 1.0 - smoothstep(0.025, 0.075, abs(r - 0.51));
    float spokes = pow(max(0.0, cos(a * 3.0)), 18.0) * (1.0 - smoothstep(0.28, 0.8, r));
    float center = (1.0 - smoothstep(0.0, 0.26, r)) * 0.48;
    gl_FragColor = vec4(0.27, 1.0, 0.42, max(max(edge, innerHex), max(spokes, center)));
  }
`;

const arcShader = `
  uniform float uTime;
  uniform float uPower;
  varying vec2 vUv;
  void main() {
    float envelope = smoothstep(0.0, 0.12, vUv.x) * (1.0 - smoothstep(0.88, 1.0, vUv.x));
    float center = 0.5 + 0.11 * sin(vUv.x * 30.0 + uTime * 0.035) + 0.05 * sin(vUv.x * 57.0 - uTime * 0.051);
    float core = 1.0 - smoothstep(0.018, 0.085, abs(vUv.y - center));
    float branch = 1.0 - smoothstep(0.025, 0.075, abs(vUv.y - (center + 0.18 * sin(vUv.x * 21.0 + uTime * 0.027))));
    float alpha = max(core, branch * 0.48) * envelope * uPower;
    gl_FragColor = vec4(0.42, 1.0, 0.58, alpha);
  }
`;

function createMaterial(fragmentShader: string, charge = false): ShaderMaterial {
  return new ShaderMaterial({
    uniforms: { uTime: { value: 0 }, ...(charge ? { uPower: { value: 0 } } : {}) },
    vertexShader,
    fragmentShader,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    blending: AdditiveBlending,
    toneMapped: false,
  });
}

export class StormRenderer {
  private readonly renderer: WebGLRenderer;
  private readonly composer: EffectComposer;
  private readonly renderPass: RenderPass;
  private readonly bloomPass: UnrealBloomPass;
  private readonly outputPass: OutputPass;
  private readonly scene = new Scene();
  private readonly camera = new OrthographicCamera(0, 1, 1, 0, 0.1, 20);
  private readonly geometry = new PlaneGeometry(1, 1);
  private readonly chargeMaterial = createMaterial(chargeShader, true);
  private readonly sealMaterial = createMaterial(sealShader);
  private readonly arcMaterial = createMaterial(arcShader, true);
  private readonly chargeMeshes: Mesh[] = [];
  private readonly sealMeshes: Mesh[] = [];
  private readonly arcMesh = new Mesh(this.geometry, this.arcMaterial);
  private width = 0;
  private height = 0;
  private disposed = false;

  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new WebGLRenderer({ canvas, alpha: true, antialias: false, powerPreference: "low-power" });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.35));
    this.renderer.setClearColor(0x000000, 1);
    this.camera.position.z = 10;
    this.arcMesh.position.z = 0.1;
    this.arcMesh.visible = false;
    this.scene.add(this.arcMesh);
    for (let index = 0; index < 2; index += 1) {
      const charge = new Mesh(this.geometry, this.chargeMaterial);
      const seal = new Mesh(this.geometry, this.sealMaterial);
      charge.position.z = 0.2;
      seal.position.z = 0.25;
      charge.visible = false;
      seal.visible = false;
      this.chargeMeshes.push(charge);
      this.sealMeshes.push(seal);
      this.scene.add(charge, seal);
    }
    this.composer = new EffectComposer(this.renderer);
    this.renderPass = new RenderPass(this.scene, this.camera);
    this.bloomPass = new UnrealBloomPass(new Vector2(1, 1), 0.68, 0.42, 0.1);
    this.outputPass = new OutputPass();
    this.composer.addPass(this.renderPass);
    this.composer.addPass(this.bloomPass);
    this.composer.addPass(this.outputPass);
  }

  render(state: StormSnapshot, width: number, height: number, timestampMs: number): void {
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
    this.chargeMaterial.uniforms.uTime!.value = timestampMs;
    this.sealMaterial.uniforms.uTime!.value = timestampMs / 1000;
    this.arcMaterial.uniforms.uTime!.value = timestampMs;
    state.charges.forEach((effect, index) => {
      const mesh = this.chargeMeshes[index];
      if (!mesh) return;
      mesh.visible = true;
      mesh.position.set(effect.x * width, (1 - effect.y) * height, 0.2);
      const size = Math.max(70, effect.radius * Math.min(width, height) * 2);
      mesh.scale.set(size, size, 1);
      mesh.rotation.z = effect.tilt;
      this.chargeMaterial.uniforms.uPower!.value = effect.power;
    });
    for (let index = state.charges.length; index < this.chargeMeshes.length; index += 1) {
      const mesh = this.chargeMeshes[index];
      if (mesh) mesh.visible = false;
    }
    state.seals.forEach((effect, index) => {
      const mesh = this.sealMeshes[index];
      if (!mesh) return;
      mesh.visible = true;
      mesh.position.set(effect.x * width, (1 - effect.y) * height, 0.25);
      const size = Math.max(76, effect.radius * Math.min(width, height) * 2.1);
      mesh.scale.set(size, size, 1);
      mesh.rotation.z = effect.tilt;
    });
    for (let index = state.seals.length; index < this.sealMeshes.length; index += 1) {
      const mesh = this.sealMeshes[index];
      if (mesh) mesh.visible = false;
    }
    if (state.arc) {
      const fromX = state.arc.fromX * width;
      const fromY = (1 - state.arc.fromY) * height;
      const toX = state.arc.toX * width;
      const toY = (1 - state.arc.toY) * height;
      const deltaX = toX - fromX;
      const deltaY = toY - fromY;
      this.arcMesh.visible = true;
      this.arcMesh.position.set((fromX + toX) / 2, (fromY + toY) / 2, 0.1);
      this.arcMesh.scale.set(Math.max(42, Math.hypot(deltaX, deltaY)), 38, 1);
      this.arcMesh.rotation.z = Math.atan2(deltaY, deltaX);
      this.arcMaterial.uniforms.uPower!.value = state.arc.power;
    } else this.arcMesh.visible = false;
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
    this.chargeMaterial.dispose();
    this.sealMaterial.dispose();
    this.arcMaterial.dispose();
    this.renderer.dispose();
  }
}
