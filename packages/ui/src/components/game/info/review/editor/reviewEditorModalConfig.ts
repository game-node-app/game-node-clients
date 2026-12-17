/**
 * Shared modal sizing for every `GameInfoReviewEditorView` call site. The
 * editor renders its own header and footer, so modals hide theirs and use the
 * 800x900 Figma window.
 */
export const REVIEW_EDITOR_MODAL_STYLES = {
  inner: {
    padding: 16,
    alignItems: "center",
  },
  content: {
    // Mantine's modal content uses `flex: 0 0 var(--modal-size)` (440px by
    // default), so overriding width alone would still be clamped.
    flex: "0 0 auto",
    maxWidth: 800,
    maxHeight: 900,
    width: "min(800px, calc(100vw - 32px))",
    height: "min(900px, calc(100dvh - 32px))",
    overflow: "hidden",
  },
  // The editor fills the modal height and scrolls only its body; without a
  // bounded body the auto-height editor pushes the footer past the content.
  body: {
    display: "flex",
    height: "100%",
    flexDirection: "column",
    overflow: "hidden",
  },
} as const;

/** Lets the shared CSS turn the modal full-screen on narrow viewports. */
export const REVIEW_EDITOR_MODAL_CLASS_NAMES = {
  inner: "gn-review-editor-modal-inner",
  content: "gn-review-editor-modal-content",
} as const;
