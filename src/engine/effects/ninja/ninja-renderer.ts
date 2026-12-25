import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Mesh,
  OrthographicCamera,
  PlaneGeometry,
  Points,
  Scene,
  ShaderMaterial,
  Vector2,
  WebGLRenderer,
} from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import type { NinjaEffectSnapshot } from "./ninja-mode";

const MAX_PARTICLES = 48;

const quadVertexShader = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const orbFragmentShader = `
  uniform float uTime;
  uniform float uCharge;
  varying vec2 vUv;
  void main() {
    vec2 p = (vUv - 0.5) * 2.0;
    float r = length(p);
    if (r > 1.0) discard;
    float angle = atan(p.y, p.x);
    float shell = exp(-pow((r - (0.72 + 0.06 * sin(angle * 5.0 + uTime * 2.3))) * 13.0, 2.0));
    float inner = exp(-r * (4.5 - uCharge * 1.3));
    float core = 1.0 - smoothstep(0.12, 0.53, r);
    float shimmer = 0.65 + 0.35 * sin(angle * 7.0 - uTime * 3.0 + r * 11.0);
    float alpha = clamp(inner * 0.75 + shell * 0.9 + core * 0.45, 0.0, 1.0);
    vec3 deepBlue = vec3(0.04, 0.18, 0.72);
    vec3 airCyan = vec3(0.16, 0.82, 1.0);
    vec3 color = mix(deepBlue, airCyan, clamp(uCharge * 0.55 + shell * shimmer, 0.0, 1.0));
    gl_FragColor = vec4(color * (0.72 + uCharge * 0.65), alpha);
  }
`;

const bladeFragmentShader = `
  uniform float uTime;
  uniform float uCharge;
  varying vec2 vUv;
  void main() {
    vec2 p = (vUv - 0.5) * 2.0;
    float curve = 0.18 * sin((p.y + 1.0) * 1.35 + uTime * 0.8);
    float width = 0.35 * (1.0 - 0.28 * abs(p.y));
    float body = 1.0 - smoothstep(width - 0.08, width, abs(p.x - curve));
    float tip = 1.0 - smoothstep(0.72, 1.0, abs(p.y));
    float innerLine = exp(-abs(p.x - curve) * 24.0) * tip;
    float alpha = max(body * tip, innerLine * 0.75) * (0.55 + 0.45 * uCharge);
    if (alpha < 0.02) discard;
    vec3 color = mix(vec3(0.10, 0.38, 0.95), vec3(0.55, 0.96, 1.0), clamp(innerLine + uCharge * 0.55, 0.0, 1.0));
    gl_FragColor = vec4(color, alpha);
  }
`;

const flashFragmentShader = `
  uniform float uProgress;
  varying vec2 vUv;
  void main() {
    vec2 p = (vUv - 0.5) * 2.0;
    float r = length(p);
    float ring = 1.0 - smoothstep(0.08, 0.18, abs(r - mix(0.12, 0.82, uProgress)));
    float center = (1.0 - smoothstep(0.0, 0.42, r)) * (1.0 - uProgress);
    float alpha = max(ring, center) * (1.0 - uProgress);
    gl_FragColor = vec4(vec3(0.55, 0.88, 1.0), alpha);
  }
`;

const particleVertexShader = `
  attribute float aSize;
  attribute float aAlpha;
  varying float vAlpha;
  void main() {
    vAlpha = aAlpha;
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = aSize;
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const particleFragmentShader = `
  varying float vAlpha;
  void main() {
    float r = length(gl_PointCoord - 0.5);
    float alpha = (1.0 - smoothstep(0.22, 0.5, r)) * vAlpha;
    gl_FragColor = vec4(0.40, 0.82, 1.0, alpha);
  }
`;

function additiveMaterial(fragmentShader: string, uniforms: ShaderMaterial["uniforms"]): ShaderMaterial {
  return new ShaderMaterial({
    uniforms,
    vertexShader: quadVertexShader,
    fragmentShader,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    blending: AdditiveBlending,
    toneMapped: false,
  });
}

export class NinjaRenderer {
  private readonly renderer: WebGLRenderer;
  private readonly composer: EffectComposer;
  private readonly scene: Scene;
  private readonly camera: OrthographicCamera;
  private readonly renderPass: RenderPass;
  private readonly bloomPass: UnrealBloomPass;
  private readonly outputPass: OutputPass;
  private readonly orbMaterial: ShaderMaterial;
  private readonly bladeMaterial: ShaderMaterial;
  private readonly flashMaterial: ShaderMaterial;
  private readonly particleMaterial: ShaderMaterial;
  private readonly quadGeometry = new PlaneGeometry(1, 1);
  private readonly orbMesh: Mesh;
  private readonly bladeMeshes: Mesh[] = [];
  private readonly flashMesh: Mesh;
  private readonly particles: Points;
  private readonly particleGeometry = new BufferGeometry();
  private readonly particlePositions = new Float32Array(MAX_PARTICLES * 3);
  private readonly particleSizes = new Float32Array(MAX_PARTICLES);
  private readonly particleAlphas = new Float32Array(MAX_PARTICLES);
  private width = 0;
  private height = 0;
  private disposed = false;

  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new WebGLRenderer({ canvas, alpha: true, antialias: false, powerPreference: "low-power" });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.35));
    this.renderer.setClearColor(0x000000, 1);
    this.scene = new Scene();
    this.camera = new OrthographicCamera(0, 1, 1, 0, 0.1, 20);
    this.camera.position.z = 10;

    this.orbMaterial = additiveMaterial(orbFragmentShader, { uTime: { value: 0 }, uCharge: { value: 0 } });
    this.bladeMaterial = additiveMaterial(bladeFragmentShader, { uTime: { value: 0 }, uCharge: { value: 0 } });
    this.flashMaterial = additiveMaterial(flashFragmentShader, { uProgress: { value: 0 } });
    this.particleMaterial = new ShaderMaterial({
      uniforms: {},
      vertexShader: particleVertexShader,
      fragmentShader: particleFragmentShader,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      blending: AdditiveBlending,
      toneMapped: false,
    });

    this.orbMesh = new Mesh(this.quadGeometry, this.orbMaterial);
    this.orbMesh.position.z = 0.2;
    this.scene.add(this.orbMesh);
    for (let index = 0; index < 4; index += 1) {
      const blade = new Mesh(this.quadGeometry, this.bladeMaterial);
      blade.position.z = 0.1;
      this.bladeMeshes.push(blade);
      this.scene.add(blade);
    }
    this.flashMesh = new Mesh(this.quadGeometry, this.flashMaterial);
    this.flashMesh.position.z = 0.3;
    this.flashMesh.visible = false;
    this.scene.add(this.flashMesh);

    this.particleGeometry.setAttribute("position", new BufferAttribute(this.particlePositions, 3));
    this.particleGeometry.setAttribute("aSize", new BufferAttribute(this.particleSizes, 1));
    this.particleGeometry.setAttribute("aAlpha", new BufferAttribute(this.particleAlphas, 1));
    this.particles = new Points(this.particleGeometry, this.particleMaterial);
    this.particles.position.z = 0.4;
    this.scene.add(this.particles);

    this.composer = new EffectComposer(this.renderer);
    this.renderPass = new RenderPass(this.scene, this.camera);
    this.bloomPass = new UnrealBloomPass(new Vector2(1, 1), 0.9, 0.45, 0.08);
    this.outputPass = new OutputPass();
    this.composer.addPass(this.renderPass);
    this.composer.addPass(this.bloomPass);
    this.composer.addPass(this.outputPass);
  }

  render(state: NinjaEffectSnapshot, width: number, height: number, timestampMs: number): void {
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
    this.orbMaterial.uniforms.uTime!.value = timestampMs / 1000;
    this.bladeMaterial.uniforms.uTime!.value = timestampMs / 1000;
    const orb = state.orb;
    this.orbMesh.visible = orb !== null;
    for (const blade of this.bladeMeshes) blade.visible = orb !== null && state.bladeCount > 0;
    if (orb) {
      const x = orb.x * width;
      const y = (1 - orb.y) * height;
      const radius = Math.max(18, orb.radius * Math.min(width, height));
      this.orbMaterial.uniforms.uCharge!.value = orb.charge;
      this.bladeMaterial.uniforms.uCharge!.value = orb.charge;
      this.orbMesh.position.set(x, y, 0.2);
      this.orbMesh.scale.set(radius * 2, radius * 2, 1);
      this.orbMesh.rotation.z = orb.rotation;
      const orbitRadius = radius * 1.35;
      this.bladeMeshes.forEach((blade, index) => {
        const angle = orb.rotation * 0.8 + (Math.PI / 2) * index;
        blade.position.set(x + Math.cos(angle) * orbitRadius, y + Math.sin(angle) * orbitRadius, 0.1);
        blade.scale.set(radius * 1.65, radius * 0.78, 1);
        blade.rotation.z = angle + Math.PI / 2;
      });
    }

    if (state.hit) {
      const x = state.hit.x * width;
      const y = (1 - state.hit.y) * height;
      const size = Math.min(width, height) * (0.12 + state.hit.progress * 0.42);
      this.flashMesh.visible = true;
      this.flashMesh.position.set(x, y, 0.3);
      this.flashMesh.scale.set(size, size, 1);
      this.flashMaterial.uniforms.uProgress!.value = state.hit.progress;
    } else {
      this.flashMesh.visible = false;
    }

    const count = Math.min(state.particles.length, MAX_PARTICLES);
    for (let index = 0; index < count; index += 1) {
      const particle = state.particles[index];
      if (!particle) continue;
      this.particlePositions[index * 3] = particle.x * width;
      this.particlePositions[index * 3 + 1] = (1 - particle.y) * height;
      this.particlePositions[index * 3 + 2] = 0;
      this.particleSizes[index] = particle.size * (0.6 + particle.alpha * 0.7);
      this.particleAlphas[index] = particle.alpha;
    }
    this.particleGeometry.setDrawRange(0, count);
    (this.particleGeometry.getAttribute("position") as BufferAttribute).needsUpdate = true;
    (this.particleGeometry.getAttribute("aSize") as BufferAttribute).needsUpdate = true;
    (this.particleGeometry.getAttribute("aAlpha") as BufferAttribute).needsUpdate = true;
    this.composer.render();
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.composer.dispose();
    this.renderPass.dispose();
    this.bloomPass.dispose();
    this.outputPass.dispose();
    this.quadGeometry.dispose();
    this.particleGeometry.dispose();
    this.orbMaterial.dispose();
    this.bladeMaterial.dispose();
    this.flashMaterial.dispose();
    this.particleMaterial.dispose();
    this.renderer.dispose();
  }
}
