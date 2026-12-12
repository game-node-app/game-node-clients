import React from "react";

type GameNodeMarkProps = Omit<React.SVGProps<SVGSVGElement>, "viewBox">;

/**
 * The small GameNode "node" mark (the app icon art, see the Android
 * `ic_launcher_node_foreground` vector): a cut-corner frame in the brand colour
 * with a text-coloured inner frame. For places too narrow for `GameNodeLogo`,
 * such as the collapsed Dock.
 */
const GameNodeMark = ({ ...props }: GameNodeMarkProps) => {
  return (
    <svg
      role="img"
      aria-label="GameNode"
      data-slot="brand-mark"
      xmlns="http://www.w3.org/2000/svg"
      {...props}
      viewBox="159 210 683 580"
    >
      <path
        fill="var(--gn-brand)"
        fillRule="evenodd"
        d="M159 210V681.146L270.871 789.169L842 790V318.023L730.129 210H159ZM670.409 619.656H340.685L330.591 609.685V379.513H660.315L670.409 388.653V619.656Z"
      />
      <path
        fill="var(--gn-text)"
        fillRule="evenodd"
        d="M212 256V653.225L306.509 744.299L789 745V347.075L694.491 256H212ZM644.039 601.383H365.488L356.961 592.976V398.917H635.512L644.039 406.623V601.383Z"
      />
    </svg>
  );
};

export { GameNodeMark };
