export type CameraError = Readonly<{
  title: string;
  detail: string;
}>;

export async function openCamera(deviceId?: string): Promise<MediaStream> {
  if (!navigator.mediaDevices?.getUserMedia) {
    throw new Error("Camera access needs a secure context such as localhost or HTTPS.");
  }

  return navigator.mediaDevices.getUserMedia({
    audio: false,
    video: {
      ...(deviceId ? { deviceId: { exact: deviceId } } : {}),
      width: { ideal: 640, max: 640 },
      height: { ideal: 480, max: 480 },
      frameRate: { ideal: 30, max: 30 },
    },
  });
}

export function explainCameraError(error: unknown): CameraError {
  if (error instanceof DOMException) {
    switch (error.name) {
      case "NotAllowedError":
      case "PermissionDeniedError":
        return { title: "Camera permission is off", detail: "Allow camera access in your browser settings, then try again." };
      case "NotFoundError":
      case "DevicesNotFoundError":
        return { title: "No camera found", detail: "Connect a camera and reload the page." };
      case "NotReadableError":
      case "TrackStartError":
        return { title: "Camera is busy", detail: "Close other apps using the camera and try again." };
      case "OverconstrainedError":
        return { title: "Camera settings unavailable", detail: "Choose another camera or reconnect this one." };
    }
  }

  return {
    title: "Could not start the camera",
    detail: error instanceof Error ? error.message : "Check the camera connection and try again.",
  };
}

export function releaseCamera(stream: MediaStream | null): void {
  stream?.getTracks().forEach((track) => track.stop());
}
