/** Shared by the form and the server, which checks everything again. No editor or server code here. */

export const MOST_PHOTOS = 3;
/** A limit for the proof of concept. Raise it here; three photos and the text must stay under 4 MB. */
export const MAX_PHOTO = 1024 * 1024;
export const MAX_PHOTO_SIDE = 1600;
export const LONGEST_NAME = 40;
export const SHORTEST_TEXT = 10;
export const LONGEST_TEXT = 2000;
/** Hidden from people. Only programs that fill in every box fill it. */
export const TRAP_FIELD = "website";

/** Whether this site has somewhere to keep waiting reviews. Asked by the build, and again by the server on every review. */
export const canStoreReviews = (env: NodeJS.ProcessEnv = process.env): boolean => env.NODE_ENV === "development" || Boolean(env.BLOB_READ_WRITE_TOKEN || env.BLOB_STORE_ID);
