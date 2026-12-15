import { LinkComponentProps } from "@repo/ui";
import Link from "next/link";

export function LinkWrapper({
  absolute: _absolute,
  ...props
}: LinkComponentProps) {
  // Disable automatic viewport prefetching (Pages Router still prefetches on
  // hover) so pages with dozens of cards/tiles don't download 50+ unrelated
  // route chunks during initial load.
  return <Link prefetch={false} {...props} href={props.href} />;
}
