import { hotkey, type HotkeysProviderOptions } from "@tanstack/react-hotkeys";

/**
 * Shared keyboard shortcuts. Defined once so hooks, hints and tests all read
 * the same bindings.
 */
export const HOTKEYS = {
  searchFocus: hotkey("/"),
  close: hotkey("Escape"),
  library: {
    addToCollection: hotkey("C"),
    toggleFavorite: hotkey("F"),
    quickEdit: hotkey("E"),
    quickEditSpace: hotkey("Space"),
    statuses: [hotkey("1"), hotkey("2"), hotkey("3"), hotkey("4"), hotkey("5")],
    closePanel: hotkey("Escape"),
  },
  collectionEntry: {
    back: hotkey("Escape"),
    next: hotkey("J"),
    previous: hotkey("K"),
  },
  reviewFeed: {
    next: hotkey("J"),
    previous: hotkey("K"),
  },
  captures: {
    previous: hotkey("ArrowLeft"),
    next: hotkey("ArrowRight"),
    toggleLike: hotkey("L"),
    toggleCinema: hotkey("F"),
    zoomIn: hotkey({ default: "+", alternates: ["="] }),
    zoomOut: hotkey({ default: "-", alternates: ["_"] }),
    resetZoom: hotkey("0"),
    close: hotkey("Escape"),
  },
  whatToPlay: {
    left: hotkey("ArrowLeft"),
    right: hotkey("ArrowRight"),
    skip: hotkey("Space"),
  },
  ruinsBoot: {
    skip: hotkey({ default: "Escape", alternates: ["Enter"] }),
  },
  settings: {
    close: hotkey("Escape"),
  },
} as const;

/**
 * Defaults applied by the root HotkeysProvider (and everything under it).
 * A keydown another component already handled is left alone.
 */
export const HOTKEYS_PROVIDER_DEFAULTS: HotkeysProviderOptions = {
  hotkey: { ignoreDefaultPrevented: true },
};

const NON_TEXT_INPUT_TYPES = new Set([
  "checkbox",
  "radio",
  "range",
  "color",
  "file",
  "button",
  "submit",
  "reset",
  "image",
  "hidden",
]);

function isEditableElement(element: Element): boolean | undefined {
  if (element.localName === "input") {
    const input = element as HTMLInputElement;
    if (NON_TEXT_INPUT_TYPES.has(input.type)) return false;
    return !input.readOnly;
  }
  if (element.localName === "textarea") {
    return !(element as HTMLTextAreaElement).readOnly;
  }
  if (element.localName === "select") return true;

  const role = element.getAttribute("role")?.trim().split(/\s+/)[0];
  if (role === "textbox" || role === "searchbox") return true;

  const contentEditable = element.getAttribute("contenteditable");
  if (contentEditable !== null) {
    return contentEditable.toLowerCase() !== "false";
  }
  if ((element as HTMLElement).isContentEditable === true) return true;
  return undefined;
}

/**
 * Whether a key event target is inside an editable text field, where typing
 * shortcuts should stay out of the way.
 */
export function isTypingTarget(target: EventTarget | null): boolean {
  if (
    target == null ||
    typeof (target as Node).nodeType !== "number" ||
    (target as Node).nodeType !== 1
  ) {
    return false;
  }

  let element: Element | null = target as Element;
  while (element) {
    const editable = isEditableElement(element);
    if (editable !== undefined) return editable;
    element = element.parentElement;
  }
  return false;
}
