/** The networks a store can link to, in the order shown. Their names are the same in every language. */
export const NETWORKS = [
  { id: "instagram", name: "Instagram" },
  { id: "facebook", name: "Facebook" },
  { id: "tiktok", name: "TikTok" },
  { id: "youtube", name: "YouTube" },
  { id: "pinterest", name: "Pinterest" },
  { id: "x", name: "X" },
] as const;

export type NetworkId = (typeof NETWORKS)[number]["id"];
