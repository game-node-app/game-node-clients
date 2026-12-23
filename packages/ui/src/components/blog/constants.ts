export const BLOG_POSTS_FEED_DEFAULT_LIMIT = 6;
export const BLOG_FEATURED_POSTS_LIMIT = 4;
/** Cards under each "more highlights" tab. */
export const BLOG_HIGHLIGHTS_POSTS_LIMIT = 3;
export const BLOG_LATEST_POSTS_LIMIT = 5;
export const BLOG_REVIEWS_POSTS_LIMIT = 6;
/** A category column: two cover cards over three rows. */
export const BLOG_CATEGORY_POSTS_LIMIT = 5;
/** The blog's own page width; it does not follow the site container. */
export const BLOG_CONTAINER_CLASS = "mx-auto w-full max-w-[80rem]";
/**
 * Edge-to-edge band: cancels the 16px page padding and, on the web shell, the width reserved for
 * the side Dock, which then floats over the band. The variable is unset where there is no Dock.
 */
export const BLOG_BLEED_CLASS =
  "-mr-4 ml-[calc(-1rem-var(--app-shell-navbar-offset,0px))]";
/** Keeps the content of a bleeding band clear of the Dock. */
export const BLOG_BLEED_INSET_CLASS = "pl-[var(--app-shell-navbar-offset,0px)]";

/** Cut corners shared by the portal's covers and frames: a notch top left, a bevel bottom right. */
export const BLOG_CHAMFER_CLASS =
  "[clip-path:polygon(0_12px,8px_0,100%_0,100%_calc(100%-20px),calc(100%-20px)_100%,0_100%)]";
