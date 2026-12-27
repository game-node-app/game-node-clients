import { Button } from "@mantine/core";
import { useTranslation } from "@repo/locales";
import Link from "next/link";

interface Props {
  size?: "md" | "lg";
  mt?: number;
  variant?: "filled" | "default";
}

/** Link to the page of the desktop app. The label wraps in very narrow cards. */
const DesktopDetailsButton = ({ size = "lg", mt, variant }: Props) => {
  const { t } = useTranslation();

  return (
    <Button
      component={Link}
      href="/desktop"
      size={size}
      mt={mt}
      variant={variant}
      radius={8}
      h="auto"
      py={size === "lg" ? 14 : 11}
      maw="100%"
      styles={{
        label: { whiteSpace: "normal", height: "auto", lineHeight: 1.2 },
      }}
    >
      {t("desktop.actions.details")}
    </Button>
  );
};

export { DesktopDetailsButton };
