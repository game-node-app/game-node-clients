import { getServerStoredIcon } from "#@/util/getServerStoredImages";
import { Image } from "@mantine/core";
import { IconBrandSteam, IconBrandXbox } from "@tabler/icons-react";

export interface ImporterSourceIconProps {
  source: string;
  size?: number;
}

/**
 * Provider mark shown next to the source name. Steam and Xbox use crisp
 * vectors; the remaining providers use the icons stored by the API.
 */
const ImporterSourceIcon = ({ source, size = 20 }: ImporterSourceIconProps) => {
  if (source === "steam") {
    return <IconBrandSteam size={size} className={"shrink-0"} aria-hidden />;
  }

  if (source === "xbox") {
    return <IconBrandXbox size={size} className={"shrink-0"} aria-hidden />;
  }

  return (
    <Image
      src={getServerStoredIcon(source)}
      w={size}
      h={size}
      fit="contain"
      alt=""
      className={"shrink-0"}
    />
  );
};

export { ImporterSourceIcon };
