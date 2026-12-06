import { cn } from "@repo/ui";

interface Props {
  className?: string;
}

/**
 * Compact GameNode mark (the node "O") used by the collapsed Dock. Same
 * geometry as the Android app icon (`ic_launcher_node_foreground.xml`).
 */
export function DockBrandMark({ className }: Props) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="159 210 683 580"
      aria-hidden="true"
      className={cn("h-7 w-auto", className)}
    >
      {/* theme-exempt: fixed brand artwork, identical to the app icon */}
      <path
        fill="#F15025"
        d="M159 210V681.146L270.871 789.169L842 790V318.023L730.129 210H159ZM670.409 619.656H340.685L330.591 609.685V379.513H660.315L670.409 388.653V619.656Z"
      />
      {/* theme-exempt: fixed brand artwork, identical to the app icon */}
      <path
        fill="#FFFFFF"
        d="M212 256V653.225L306.509 744.299L789 745V347.075L694.491 256H212ZM644.039 601.383H365.488L356.961 592.976V398.917H635.512L644.039 406.623V601.383Z"
      />
    </svg>
  );
}
