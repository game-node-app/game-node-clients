import type { SVGProps } from "react";

export type BlogSectionIconProps = Omit<
  SVGProps<SVGSVGElement>,
  "width" | "height"
> & { size?: number };

/**
 * Solid marks of the blog's section headings, on the 20 × 20 grid of the nav glyphs. The article
 * and the box carry the chamfer of the blog covers.
 */
function Frame({ size = 20, children, ...props }: BlogSectionIconProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 20 20"
      fill="currentColor"
      fillRule="evenodd"
      aria-hidden="true"
      {...props}
    >
      {children}
    </svg>
  );
}

export function BlogHighlightsIcon(props: BlogSectionIconProps) {
  return (
    <Frame {...props}>
      <path d="M10.6 2C11 4.4 12.4 5.7 13.7 7C15.1 8.5 16 10.1 16 12C16 15.3 13.3 18 10 18C6.7 18 4 15.3 4 12C4 10.3 4.7 8.8 5.9 7.7C6.1 8.8 6.7 9.6 7.6 9.9C7.4 6.8 8.5 4 10.6 2ZM10 11.2C8.7 12.3 7.9 13.4 7.9 14.6C7.9 15.8 8.8 16.6 10 16.6C11.2 16.6 12.1 15.8 12.1 14.6C12.1 13.4 11.3 12.3 10 11.2Z" />
    </Frame>
  );
}

export function BlogLatestIcon(props: BlogSectionIconProps) {
  return (
    <Frame {...props}>
      <path d="M6 3H16.5Q17.5 3 17.5 4V13.5L14 17H3.5Q2.5 17 2.5 16V6.5ZM6 7.2V8.8H14V7.2ZM6 10.2V11.8H14V10.2ZM6 13.2V14.8H10.5V13.2Z" />
    </Frame>
  );
}

export function BlogReviewsIcon(props: BlogSectionIconProps) {
  return (
    <Frame {...props}>
      <path d="M10 2.2L12.3 7.1L17.7 7.8L13.8 11.5L14.8 16.8L10 14.2L5.2 16.8L6.2 11.5L2.3 7.8L7.7 7.1Z" />
    </Frame>
  );
}

export function BlogArchiveIcon(props: BlogSectionIconProps) {
  return (
    <Frame {...props}>
      <path d="M5 3H17Q18 3 18 4V6Q18 7 17 7H3Q2 7 2 6V5.5Z" />
      <path d="M3.5 8.3H16.5V14.5L14 17H4.5Q3.5 17 3.5 16ZM7.5 10.2V11.8H12.5V10.2Z" />
    </Frame>
  );
}

export function BlogCategoryIcon(props: BlogSectionIconProps) {
  return (
    <Frame {...props}>
      <path d="M7 2.5H14.5Q15.5 2.5 15.5 3.5V17.5L10 13.8L4.5 17.5V5Z" />
    </Frame>
  );
}
