export type Gaze = "left" | "right" | "up" | "down" | "center";

export type FaceSignals = Readonly<{
  gaze: Gaze;
  leftWink: boolean;
  rightWink: boolean;
  eyesClosed: boolean;
  mouthOpen: boolean;
}>;

/** Blendshape scores (0..1) by MediaPipe name. "Left" means the person's own left. */
export type Blendshapes = Readonly<Record<string, number>>;

const GAZE_ON = 0.45;
const CLOSED = 0.55;
const OPEN = 0.3;

export function readFaceSignals(shapes: Blendshapes): FaceSignals {
  const score = (name: string) => shapes[name] ?? 0;
  const blinkLeft = score("eyeBlinkLeft");
  const blinkRight = score("eyeBlinkRight");
  const eyesClosed = blinkLeft > CLOSED && blinkRight > CLOSED;

  const directions: [Gaze, number][] = [
    ["left", (score("eyeLookOutLeft") + score("eyeLookInRight")) / 2],
    ["right", (score("eyeLookInLeft") + score("eyeLookOutRight")) / 2],
    ["up", (score("eyeLookUpLeft") + score("eyeLookUpRight")) / 2],
    ["down", (score("eyeLookDownLeft") + score("eyeLookDownRight")) / 2],
  ];
  let gaze: Gaze = "center";
  let best = GAZE_ON;
  for (const [name, value] of directions) {
    if (value > best) {
      gaze = name;
      best = value;
    }
  }

  return {
    gaze: eyesClosed ? "center" : gaze,
    leftWink: blinkLeft > CLOSED && blinkRight < OPEN,
    rightWink: blinkRight > CLOSED && blinkLeft < OPEN,
    eyesClosed,
    mouthOpen: score("jawOpen") > 0.4,
  };
}
