import type { ReactNode } from "react";

interface Props {
  label: string;
  collapsed: boolean;
  children: ReactNode;
}

/**
 * Group title when the Dock is open, divider when it is collapsed.
 */
export function DockGroup({ label, collapsed, children }: Props) {
  return (
    <div className="flex flex-col gap-3">
      {/* Same height open (title) and collapsed (divider), so the items below do
          not jump vertically when the Dock flips state mid-animation. */}
      <div className="flex h-4 items-center">
        {collapsed ? (
          <div
            aria-hidden="true"
            className="h-px w-full bg-nav-border animate-gn-fade-in motion-reduce:animate-none"
          />
        ) : (
          <span
            data-slot="nav-group-label"
            className="animate-gn-fade-in motion-reduce:animate-none whitespace-nowrap text-[12px] font-normal leading-[normal] text-nav-muted"
          >
            {label}
          </span>
        )}
      </div>
      <div className="flex flex-col gap-1">{children}</div>
    </div>
  );
}
