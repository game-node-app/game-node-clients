import React from "react";
import { cn } from "#@/util";
import classes from "./GameNodeLogo.module.css";

type GameNodeLogoProps = React.ComponentPropsWithoutRef<"img">;

/**
 * Both wordmarks are rendered and CSS keeps the one that matches the theme, so
 * the choice follows `ThemeScope` subtrees and is already right on first paint.
 */
const GameNodeLogo = ({
  className = "w-full h-auto max-h-full",
  ...props
}: GameNodeLogoProps) => {
  return (
    <>
      <img
        alt={"GameNode logo"}
        data-slot={"brand-logo"}
        {...props}
        className={cn(className, classes.default)}
        src={"/img/main-logo.png"}
      />
      <img
        alt={"GameNode logo"}
        data-slot={"brand-logo"}
        {...props}
        className={cn(className, classes.light)}
        src={"/img/main-logo-light.svg"}
      />
    </>
  );
};

export { GameNodeLogo };
