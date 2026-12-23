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
    <div className="group/dock-group flex flex-col gap-3">
      {collapsed ? (
        // same height as the open title, so the icons stay put when switching
        <div
          aria-hidden="true"
          // the first divider lines up with the blog bar border; the icons do not move
          className="flex h-[14px] items-center group-first/dock-group:-translate-y-[15px]"
        >
          <div className="h-px w-full bg-nav-border" />
        </div>
      ) : (
        <span
          data-slot="nav-group-label"
          className="text-[12px] font-normal leading-[normal] text-nav-muted"
        >
          {label}
        </span>
      )}
      <div className="flex flex-col gap-1">{children}</div>
    </div>
  );
}
