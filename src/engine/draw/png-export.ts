export async function exportDrawingPng(inkCanvas: HTMLCanvasElement, video: HTMLVideoElement | null, includeCamera: boolean): Promise<Blob> {
  const output = document.createElement("canvas");
  output.width = Math.max(1, inkCanvas.width);
  output.height = Math.max(1, inkCanvas.height);
  const context = output.getContext("2d");
  if (!context) throw new Error("Could not create a PNG canvas.");

  context.save();
  context.translate(output.width, 0);
  context.scale(-1, 1);
  if (includeCamera && video && video.videoWidth > 0 && video.videoHeight > 0) {
    const scale = Math.max(output.width / video.videoWidth, output.height / video.videoHeight);
    const width = video.videoWidth * scale;
    const height = video.videoHeight * scale;
    context.drawImage(video, (output.width - width) / 2, (output.height - height) / 2, width, height);
  }
  context.drawImage(inkCanvas, 0, 0);
  context.restore();

  const blob = await new Promise<Blob>((resolve, reject) => {
    output.toBlob((result) => result ? resolve(result) : reject(new Error("The PNG could not be encoded.")), "image/png");
  });
  return blob;
}

export async function downloadDrawingPng(inkCanvas: HTMLCanvasElement, video: HTMLVideoElement | null, includeCamera: boolean): Promise<void> {
  const blob = await exportDrawingPng(inkCanvas, video, includeCamera);
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "air-magic-drawing.png";
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
