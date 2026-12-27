import { Button } from "@mantine/core";
import { useTranslation } from "@repo/locales";
import { IconBrandWindows, IconDownload } from "@tabler/icons-react";
import type { DesktopRelease } from "./desktopRelease";

type Props = { release: DesktopRelease };

/** The two downloads of the newest stable version. */
export const DesktopDownloadButtons = ({ release }: Props) => (
  <>
    <DesktopDownloadButton system="windows" release={release} />
    <DesktopDownloadButton system="linux" release={release} />
  </>
);

type ButtonProps = Props & { system: "windows" | "linux" };

export const DesktopDownloadButton = ({ system, release }: ButtonProps) => {
  const { t } = useTranslation();
  const Icon = system === "windows" ? IconBrandWindows : IconDownload;

  return (
    <Button
      component="a"
      href={system === "windows" ? release.windowsUrl : release.linuxUrl}
      size="md"
      radius={8}
      leftSection={<Icon size={20} aria-hidden />}
    >
      {t(`desktop.actions.${system}`)}
    </Button>
  );
};
