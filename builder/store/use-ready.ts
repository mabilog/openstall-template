"use client";

import { useSyncExternalStore } from "react";

const never = () => () => {};

/** False in the page as it arrives, true once it works. For controls that can do nothing without JavaScript. */
export const useReady = (): boolean => useSyncExternalStore(never, () => true, () => false);
