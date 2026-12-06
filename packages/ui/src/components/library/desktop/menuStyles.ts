/**
 * Shared recipes of the W7 menus: raised surface, strong border, 12px radius,
 * 6px padding, 10px uppercase section labels and 8px item radius (design.md §4,
 * figma-spec/menu-sort.tsx).
 */
export const LIBRARY_MENU_DROPDOWN_CLASS =
  "rounded-xl border border-line-strong bg-nav-raised p-1.5 shadow-xl";

export const LIBRARY_MENU_LABEL_CLASS =
  "px-2 pb-1 pt-2 text-[10px] font-semibold uppercase tracking-wide text-dimmed-1";

export const LIBRARY_MENU_ITEM_CLASS =
  "rounded-md px-2 py-2 text-sm text-nav-text";

export const LIBRARY_MENU_ITEM_ACTIVE_CLASS = "bg-brand/[0.12]";

export const LIBRARY_MENU_DIVIDER_CLASS = "my-1 border-nav-border";
