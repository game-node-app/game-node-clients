import type { CSSProperties } from "react";

/**
 * Mantine-only styles for mobile bottom sheets on the web build. The Ionic
 * modal wrapper ignores `styles`, so the native app keeps the default Ionic
 * sheet presentation (native drag handle and swipe-to-dismiss).
 */
export const sheetModalStyles = {
  inner: { padding: 0, alignItems: "flex-end" },
  content: {
    width: "100%",
    maxWidth: "100%",
    margin: 0,
    maxHeight: "90dvh",
    display: "flex",
    flexDirection: "column",
    borderRadius: "20px 20px 0 0",
    background: "var(--gn-paper-7)",
  },
  body: {
    padding: 0,
    flex: 1,
    minHeight: 0,
    display: "flex",
    flexDirection: "column",
  },
} satisfies Record<"inner" | "content" | "body", CSSProperties>;
