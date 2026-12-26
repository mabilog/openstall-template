import type { ItemRootProps } from "@/builder/store/item";
import { Placeholder } from "@/builder/store/placeholder";
import { t, type StoreData } from "@/builder/store/store-data";
import { StoreImage, type Photo } from "@/builder/store/store-image";
import {
  playerUrl,
  VIDEO_ID,
  type Video as SavedVideo,
} from "@/builder/store/youtube";
import { Player, Thumbnail } from "./player";
import styles from "./styles.module.css";

export type VideoProps = {
  root: ItemRootProps;
  store: StoreData;
  isEditing?: boolean;
  video: SavedVideo | null;
  cover: Photo | null;
  title: string;
};

/** Without a cover of our own, the picture comes straight from YouTube. */
export function Video({
  root,
  store,
  isEditing,
  video,
  cover,
  title,
}: VideoProps) {
  const isReady = video?.service === "youtube" && VIDEO_ID.test(video.id);
  const first = store.firstPhoto === root["data-item"];
  if (!isReady && !isEditing) return null;
  return (
    <div {...root} className={styles.video}>
      {isReady ? (
        <Player
          key={video.id}
          src={playerUrl(video)}
          title={title}
          tall={video.tall}
          play={t(store, "media.video", { title })}
          cover={
            cover ? (
              <StoreImage
                store={store}
                image={{ ...cover, decorative: true }}
                sizes="(max-width: 767px) 100vw, (max-width: 1200px) 80vw, 1200px"
                first={first}
              />
            ) : (
              <Thumbnail id={video.id} first={first} />
            )
          }
        />
      ) : (
        <Placeholder />
      )}
    </div>
  );
}
