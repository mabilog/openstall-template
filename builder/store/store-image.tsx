import Image, { getImageProps } from "next/image";
import type { ImageRef } from "@/builder/content/schemas";
import { imageUrl, localize, type StoreData } from "./store-data";

export type Photo = ImageRef;

/** The only way modules show photos. `first` is for the first photo of a page. `mobile` is another photo for a phone. */
export function StoreImage({ store, image, sizes, className, first, part, mobile }: {
  store: StoreData;
  image: ImageRef;
  sizes: string;
  className?: string;
  first?: boolean;
  /** Its name for custom CSS, as listed under `parts` in settings.ts. */
  part?: string;
  mobile?: ImageRef | null;
}) {
  const src = imageUrl(store, image);
  const { decorative, alt, width, height } = image;
  const loading = { loading: first ? ("eager" as const) : ("lazy" as const), fetchPriority: first ? ("high" as const) : undefined };
  // The image service cannot read the editor's own addresses, and does not resize SVG.
  const isPlain = (own: ImageRef) => imageUrl(store, own) !== own.src || own.src.endsWith(".svg");
  const props = { src, alt: decorative ? "" : localize(store, alt), width, height, sizes, className, "data-part": part, ...loading, unoptimized: isPlain(image) };
  if (!mobile) return <Image {...props} alt={props.alt} />;
  const { props: small } = getImageProps({ src: imageUrl(store, mobile), alt: "", width: mobile.width, height: mobile.height, sizes, unoptimized: isPlain(mobile) });
  return (
    <picture style={{ display: "contents" }}>
      <source media="(max-width: 767.98px)" srcSet={small.srcSet ?? small.src} sizes={sizes} />
      {/* eslint-disable-next-line jsx-a11y/alt-text -- next/image cannot be inside <picture>; the properties are its own, with the alt */}
      <img {...getImageProps(props).props} />
    </picture>
  );
}
