"use client";

import { useState, type ReactNode } from "react";
import { PLAYER, thumbnailUrl } from "@/builder/store/youtube";
import styles from "./styles.module.css";

/** YouTube's own picture of a video. Not every video has the large one. */
export function Thumbnail({ id, first }: { id: string; first: boolean }) {
  const [size, setSize] = useState<"large" | "small">("large");
  // When the large one is missing, YouTube sends a grey picture 120 px wide. It can arrive before React does, hence the ref.
  const check = (image: HTMLImageElement | null) => {
    if (image?.complete && image.naturalWidth > 0 && image.naturalWidth <= 120) setSize("small");
  };
  // eslint-disable-next-line @next/next/no-img-element -- it comes from YouTube as it is, not through our image service
  return <img ref={check} src={thumbnailUrl(id, size)} alt="" loading={first ? "eager" : "lazy"} referrerPolicy="no-referrer" onLoad={(event) => check(event.currentTarget)} onError={() => setSize("small")} />;
}

/** The player loads only after the press. */
export function Player({ src, title, play, tall, cover }: { src: string; title: string; play: string; tall?: true; cover: ReactNode }) {
  const [isPlaying, setIsPlaying] = useState(false);
  return (
    <div className={styles.frame} data-tall={tall} data-part="frame">
      {isPlaying ? (
        // The button is gone, so focus goes to what took its place.
        <iframe {...PLAYER} ref={(frame) => frame?.focus()} src={src} title={title} />
      ) : (
        <button type="button" aria-label={play} onClick={() => setIsPlaying(true)}>
          {cover}
          <span className={styles.play} data-part="play" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="32" height="32" fill="currentColor">
              <path d="M8 5v14l11-7z" />
            </svg>
          </span>
        </button>
      )}
    </div>
  );
}
