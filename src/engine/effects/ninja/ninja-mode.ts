import type { GestureActivation } from "@/engine/gestures/types";
import { palmCenter, palmScale } from "@/engine/gestures/geometry";
import type { TrackedHand } from "@/engine/tracking/smoother";

export type NinjaOrbState = Readonly<{
  x: number;
  y: number;
  radius: number;
  charge: number;
  rotation: number;
  thrown: boolean;
}>;
export type NinjaParticleState = Readonly<{ x: number; y: number; size: number; alpha: number }>;
export type NinjaEffectSnapshot = Readonly<{
  orb: NinjaOrbState | null;
  bladeCount: number;
  hit: Readonly<{ x: number; y: number; progress: number }> | null;
  particles: readonly NinjaParticleState[];
}>;

type Orb = {
  x: number;
  y: number;
  radius: number;
  charge: number;
  rotation: number;
  thrown: boolean;
  velocityX: number;
  velocityY: number;
};
type Particle = { x: number; y: number; velocityX: number; velocityY: number; life: number; maxLife: number; size: number };
type PalmSample = Readonly<{ handIndex: number; x: number; y: number; timestampMs: number }>;

const FLICK_SPEED = 0.9;
const MAX_THROW_SPEED = 2.2;
const FLASH_LIFE = 0.38;

export class NinjaModeEffect {
  private orb: Orb | null = null;
  private previousPalm: PalmSample | null = null;
  private bladeCount = 0;
  private waitingForRelease = false;
  private particles: Particle[] = [];
  private hit: { x: number; y: number; life: number } | null = null;
  private lastStepMs: number | null = null;
  private particleLimit = 24;

  setParticleLimit(limit: number): void {
    this.particleLimit = Math.max(0, Math.min(40, Math.floor(limit)));
    if (this.particles.length > this.particleLimit) this.particles.length = this.particleLimit;
  }

  update(hands: readonly TrackedHand[], gestures: readonly GestureActivation[], timestampMs: number): void {
    const openPalm = gestures.find((gesture) => gesture.name === "open-palm" && gesture.handIndex !== null);
    if (!openPalm || openPalm.handIndex === null) {
      if (this.orb && !this.orb.thrown) this.orb = null;
      this.bladeCount = 0;
      this.previousPalm = null;
      this.waitingForRelease = false;
      return;
    }

    const handIndex = openPalm.handIndex;
    const hand = hands[handIndex];
    if (!hand) {
      this.previousPalm = null;
      this.bladeCount = 0;
      return;
    }
    if (this.waitingForRelease) return;

    const center = palmCenter(hand);
    const scale = palmScale(hand);
    if (!this.orb || this.orb.thrown) {
      this.orb = {
        x: center.x,
        y: center.y,
        radius: Math.max(0.035, Math.min(scale * 0.55, 0.14)),
        charge: 0,
        rotation: 0,
        thrown: false,
        velocityX: 0,
        velocityY: 0,
      };
    }
    this.orb.radius = Math.max(0.035, Math.min(scale * 0.55, 0.14));
    this.orb.charge = Math.max(this.orb.charge, Math.min(1, openPalm.heldMs / 1300));
    this.orb.rotation = timestampMs * 0.0016;

    if (this.previousPalm && this.previousPalm.handIndex === handIndex) {
      const elapsedSeconds = (timestampMs - this.previousPalm.timestampMs) / 1000;
      if (elapsedSeconds > 0.01 && elapsedSeconds < 0.7) {
        const velocityX = (center.x - this.previousPalm.x) / elapsedSeconds;
        const velocityY = (center.y - this.previousPalm.y) / elapsedSeconds;
        const speed = Math.hypot(velocityX, velocityY);
        if (speed >= FLICK_SPEED) {
          const clippedSpeed = Math.min(speed, MAX_THROW_SPEED);
          this.orb.thrown = true;
          this.orb.velocityX = (velocityX / speed) * clippedSpeed;
          this.orb.velocityY = (velocityY / speed) * clippedSpeed;
          this.waitingForRelease = true;
        }
      }
    }

    if (!this.orb.thrown) {
      this.orb.x = center.x;
      this.orb.y = center.y;
    }
    this.bladeCount = hands.length >= 2 && !this.orb.thrown ? 4 : 0;
    this.previousPalm = { handIndex, x: center.x, y: center.y, timestampMs };
  }

  step(timestampMs: number): void {
    const elapsedSeconds = this.lastStepMs === null ? 0 : Math.min(0.05, Math.max(0, (timestampMs - this.lastStepMs) / 1000));
    this.lastStepMs = timestampMs;
    if (this.orb?.thrown) {
      this.orb.x += this.orb.velocityX * elapsedSeconds;
      this.orb.y += this.orb.velocityY * elapsedSeconds;
      if (this.orb.x < 0 || this.orb.x > 1 || this.orb.y < 0 || this.orb.y > 1) {
        const x = Math.min(1, Math.max(0, this.orb.x));
        const y = Math.min(1, Math.max(0, this.orb.y));
        this.createImpact(x, y);
        this.orb = null;
        this.bladeCount = 0;
      }
    }
    for (const particle of this.particles) {
      particle.x += particle.velocityX * elapsedSeconds;
      particle.y += particle.velocityY * elapsedSeconds;
      particle.life -= elapsedSeconds;
    }
    this.particles = this.particles.filter((particle) => particle.life > 0);
    if (this.hit) {
      this.hit.life -= elapsedSeconds;
      if (this.hit.life <= 0) this.hit = null;
    }
  }

  snapshot(): NinjaEffectSnapshot {
    return {
      orb: this.orb ? {
        x: this.orb.x,
        y: this.orb.y,
        radius: this.orb.radius,
        charge: this.orb.charge,
        rotation: this.orb.rotation,
        thrown: this.orb.thrown,
      } : null,
      bladeCount: this.bladeCount,
      hit: this.hit ? { x: this.hit.x, y: this.hit.y, progress: 1 - this.hit.life / FLASH_LIFE } : null,
      particles: this.particles.map((particle) => ({
        x: particle.x,
        y: particle.y,
        size: particle.size,
        alpha: Math.max(0, particle.life / particle.maxLife),
      })),
    };
  }

  reset(): void {
    this.orb = null;
    this.previousPalm = null;
    this.bladeCount = 0;
    this.waitingForRelease = false;
    this.particles = [];
    this.hit = null;
    this.lastStepMs = null;
  }

  private createImpact(x: number, y: number): void {
    this.hit = { x, y, life: FLASH_LIFE };
    this.particles = Array.from({ length: this.particleLimit }, () => {
      const angle = Math.random() * Math.PI * 2;
      const speed = 0.18 + Math.random() * 0.62;
      const life = 0.28 + Math.random() * 0.42;
      return {
        x,
        y,
        velocityX: Math.cos(angle) * speed,
        velocityY: Math.sin(angle) * speed,
        life,
        maxLife: life,
        size: 3 + Math.random() * 5,
      };
    });
  }
}
