import type { ImageRef } from "@/builder/content/schemas";
import { slugFrom } from "@/builder/content/edit";
import { encode, photoCanvas, PhotoError, whiteBehind } from "@/builder/store/photo-canvas";
import type { DraftPhoto } from "./state/draft-db";

export const MAX_SIDE = 2400;
const AIM = 1024 * 1024;

export { PhotoError };

/** A name that holds a hash of the photo, so the same photo has the same name, and a new one a new name. */
export async function photoName(base: string, blob: Blob): Promise<string> {
  const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", await blob.arrayBuffer()));
  const hash = [...digest.slice(0, 5)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
  return `/images/${base}-${hash}.${blob.type === "image/webp" ? "webp" : "jpg"}`;
}

/** Makes a photo ready to upload: upright, shrunk, and without anything else that was in the file. */
export const preparePhoto = async (file: File) => toPhoto(await photoCanvas(file, MAX_SIDE), file.name);

/**
 * Turns an SVG into a photo, for imports. Drawn as an <img>, it runs no scripts and loads nothing, and only its
 * pixels are kept.
 */
export async function prepareDrawing(file: File) {
  const svg = new DOMParser().parseFromString(await file.text(), "image/svg+xml").documentElement;
  if (svg.localName !== "svg") throw new PhotoError("broken");
  const own = (name: string) => (svg.getAttribute(name)?.endsWith("%") ? NaN : parseFloat(svg.getAttribute(name) ?? ""));
  const box = (svg.getAttribute("viewBox") ?? "").trim().split(/[\s,]+/).map(Number);
  const [width, height] = [own("width") || box[2] || 300, own("height") || box[3] || 150];
  const scale = MAX_SIDE / Math.max(width, height);
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));
  // Firefox draws nothing without a size, and a size without a box would crop instead of scale.
  if (box.length !== 4) svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
  svg.setAttribute("width", String(canvas.width));
  svg.setAttribute("height", String(canvas.height));
  const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(svg)], { type: "image/svg+xml" }));
  try {
    const picture = new Image();
    picture.src = url;
    await picture.decode();
    canvas.getContext("2d")!.drawImage(picture, 0, 0, canvas.width, canvas.height);
  } catch {
    throw new PhotoError("broken");
  } finally {
    URL.revokeObjectURL(url);
  }
  return toPhoto(canvas, file.name);
}

async function toPhoto(canvas: HTMLCanvasElement, name: string): Promise<{ photo: DraftPhoto; image: ImageRef }> {
  let type = "image/webp";
  let blob = await encode(canvas, type, 0.85);
  if (blob?.type !== type) {
    // This browser cannot write WebP.
    type = "image/jpeg";
    whiteBehind(canvas);
    blob = await encode(canvas, type, 0.85);
  }
  for (let quality = 0.7; blob && blob.size > AIM && quality > 0.3; quality -= 0.15) blob = await encode(canvas, type, quality);
  if (!blob) throw new PhotoError("broken");

  const base = slugFrom(name.replace(/\.[^.]*$/, "")).slice(0, 50).replace(/-$/, "") || "photo";
  const src = await photoName(base, blob);
  return {
    photo: { path: `public${src}`, file: blob },
    image: { src, alt: {}, decorative: false, width: canvas.width, height: canvas.height },
  };
}
