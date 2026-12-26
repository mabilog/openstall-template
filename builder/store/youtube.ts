/** A video as it is saved. `service` leaves room for others. `tall` is a Short, which is higher than it is wide. */
export type Video = { service: "youtube"; id: string; start: number; tall?: true };

export const VIDEO_ID = /^[A-Za-z0-9_-]{11}$/;
const HOSTS = ["youtube.com", "www.youtube.com", "m.youtube.com", "music.youtube.com", "youtube-nocookie.com", "www.youtube-nocookie.com"];

/** "90", "90s" and "1h2m3s" as seconds. */
function seconds(text: string | null): number {
  const [, h, m, s] = /^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?$/.exec(text ?? "") ?? [];
  return Number(h ?? 0) * 3600 + Number(m ?? 0) * 60 + Number(s ?? 0);
}

/** Reads a link to a video, or the whole code that YouTube gives for a page. null when it is neither. */
export function readVideo(pasted: string): Video | null {
  const link = (/<iframe[^>]*\ssrc=["']([^"']+)["']/i.exec(pasted)?.[1] ?? pasted).trim().replaceAll("&amp;", "&").replace(/^\/\//, "https://");
  const url = URL.parse(/^https?:\/\//i.test(link) ? link : `https://${link}`);
  if (!url) return null;
  const [first = "", second = ""] = url.pathname.split("/").filter(Boolean);
  const id =
    url.hostname === "youtu.be" ? first
    : !HOSTS.includes(url.hostname) ? ""
    : first === "watch" ? (url.searchParams.get("v") ?? "")
    : ["shorts", "embed", "live"].includes(first) ? second
    : "";
  if (!VIDEO_ID.test(id)) return null;
  const start = seconds(url.searchParams.get("t") ?? url.searchParams.get("start") ?? /^#t=(\w+)$/.exec(url.hash)?.[1] ?? null);
  return { service: "youtube", id, start, ...(first === "shorts" && { tall: true as const }) };
}

/** The address of YouTube's player without cookies. It starts at once, because it is opened by a press on play. */
export const playerUrl = ({ id, start }: Video): string => `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&playsinline=1&rel=0${start > 0 ? `&start=${start}` : ""}`;

/** YouTube's own picture of a video. Every video has the small one, 4:3 with bars that the frame cuts off. */
export const thumbnailUrl = (id: string, size: "large" | "small"): string => `https://i.ytimg.com/vi/${id}/${size === "large" ? "maxresdefault" : "hqdefault"}.jpg`;

/** What the player's <iframe> needs, in the store and in the editor's test. YouTube refuses to play without a referrer. */
export const PLAYER = { allow: "autoplay; encrypted-media; picture-in-picture; fullscreen", allowFullScreen: true, referrerPolicy: "strict-origin-when-cross-origin" } as const;
