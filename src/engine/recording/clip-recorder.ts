export type ClipRecorderState = Readonly<{ recording: boolean; status: string }>;

export class ClipRecorder {
  private recorder: MediaRecorder | null = null;
  private stream: MediaStream | null = null;
  private chunks: BlobPart[] = [];
  private onState: (state: ClipRecorderState) => void;

  constructor(onState: (state: ClipRecorderState) => void) {
    this.onState = onState;
  }

  start(canvas: HTMLCanvasElement): void {
    if (this.recorder?.state === "recording") return;
    if (typeof MediaRecorder === "undefined") throw new Error("Clip recording is unavailable in this browser.");
    if (typeof canvas.captureStream !== "function") throw new Error("This browser cannot record the stage canvas.");
    const preferredType = ["video/webm;codecs=vp9", "video/webm;codecs=vp8", "video/webm"]
      .find((type) => MediaRecorder.isTypeSupported(type));
    const options: MediaRecorderOptions | undefined = preferredType ? { mimeType: preferredType } : undefined;
    this.stream = canvas.captureStream(30);
    this.chunks = [];
    try {
      this.recorder = options ? new MediaRecorder(this.stream, options) : new MediaRecorder(this.stream);
    } catch (error) {
      this.releaseStream();
      throw error instanceof Error ? error : new Error("Could not start clip recording.");
    }
    const recorder = this.recorder;
    recorder.ondataavailable = (event: BlobEvent) => {
      if (event.data.size > 0) this.chunks.push(event.data);
    };
    recorder.onerror = () => this.onState({ recording: false, status: "Recording stopped because the browser reported an error." });
    recorder.onstop = () => {
      const blob = new Blob(this.chunks, { type: recorder.mimeType || "video/webm" });
      this.chunks = [];
      this.releaseStream();
      if (blob.size === 0) {
        this.onState({ recording: false, status: "No video data was captured. Try recording again." });
        return;
      }
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `air-magic-${new Date().toISOString().replaceAll(":", "-")}.webm`;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      this.onState({ recording: false, status: "Clip saved as WebM." });
    };
    recorder.start(1000);
    this.onState({ recording: true, status: "Recording stage clip…" });
  }

  stop(): void {
    if (this.recorder?.state === "recording") this.recorder.stop();
  }

  dispose(): void {
    const recorder = this.recorder;
    this.recorder = null;
    if (recorder) {
      recorder.ondataavailable = null;
      recorder.onerror = null;
      recorder.onstop = null;
      if (recorder.state !== "inactive") recorder.stop();
    }
    this.chunks = [];
    this.releaseStream();
  }

  private releaseStream(): void {
    this.stream?.getTracks().forEach((track) => track.stop());
    this.stream = null;
  }
}
