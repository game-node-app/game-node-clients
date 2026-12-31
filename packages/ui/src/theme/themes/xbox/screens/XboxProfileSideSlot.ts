import { createContext } from "react";

/**
 * The profile's third column, when the screen is wide enough to have one.
 * Overview blocks portal into it; `null` keeps them inline.
 */
export const XboxProfileSideSlot = createContext<HTMLElement | null>(null);
