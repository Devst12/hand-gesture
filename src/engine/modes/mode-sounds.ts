export type ModeSoundCue = "wake" | "sleep" | "switch";

export class ModeSounds {
  private context: AudioContext | null = null;
  private muted = false;

  setMuted(muted: boolean): void {
    this.muted = muted;
  }

  async unlock(): Promise<void> {
    if (this.muted || typeof window === "undefined" || typeof window.AudioContext === "undefined") return;
    this.context ??= new window.AudioContext();
    if (this.context.state === "suspended") await this.context.resume();
  }

  play(cue: ModeSoundCue): void {
    if (this.muted || !this.context || this.context.state !== "running") return;
    const now = this.context.currentTime;
    const frequencies: Readonly<Record<ModeSoundCue, readonly [number, number]>> = {
      wake: [392, 659],
      sleep: [523, 294],
      switch: [440, 554],
    };
    const [startFrequency, endFrequency] = frequencies[cue];
    const oscillator = this.context.createOscillator();
    const gain = this.context.createGain();
    oscillator.type = cue === "sleep" ? "sine" : "triangle";
    oscillator.frequency.setValueAtTime(startFrequency, now);
    oscillator.frequency.exponentialRampToValueAtTime(endFrequency, now + 0.16);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.055, now + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
    oscillator.connect(gain);
    gain.connect(this.context.destination);
    oscillator.start(now);
    oscillator.stop(now + 0.23);
  }

  async dispose(): Promise<void> {
    if (!this.context) return;
    await this.context.close();
    this.context = null;
  }
}
