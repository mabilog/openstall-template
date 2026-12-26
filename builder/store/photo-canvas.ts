/** Photos in the browser, for the editor and for the review form. */

const MAX_INPUT = 20 * 1024 * 1024;

export class PhotoError extends Error {
  constructor(readonly reason: "type" | "size" | "broken") {
    super(reason);
  }
}

export const encode = (canvas: HTMLCanvasElement, type: string, quality: number) => new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality));

/** Turns the photo upright and shrinks it. Only the pixels are taken over, so nothing else in the file is, such as where it was taken. */
export async function photoCanvas(file: File, maxSide: number): Promise<HTMLCanvasElement> {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) throw new PhotoError("type");
  if (file.size > MAX_INPUT) throw new PhotoError("size");
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" }).catch(() => {
    throw new PhotoError("broken");
  });
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return canvas;
}

/** JPEG has no transparency, so put white behind the photo. */
export function whiteBehind(canvas: HTMLCanvasElement): void {
  const context = canvas.getContext("2d")!;
  context.globalCompositeOperation = "destination-over";
  context.fillStyle = "#fff";
  context.fillRect(0, 0, canvas.width, canvas.height);
}
