import { notifications } from "@mantine/notifications";
import { useTranslation } from "@repo/locales";
import { IconPlugConnected, IconRefreshDot } from "@tabler/icons-react";
import { useQueryClient } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { CardRow } from "#@/components/preferences/list/CardRow";

interface Props {
  /** Extra rows an app owns (e.g. the Android widget period), shown before "clear cache". */
  children?: ReactNode;
}

/** "Apps & tools" rows: GameNode + AI (MCP) and the local cache. */
const PreferencesMiscItems = ({ children }: Props) => {
  const { t } = useTranslation();
  const queryClient = useQueryClient();

  return (
    <>
      <CardRow
        icon={<IconPlugConnected size={20} />}
        title={t("mcp.title")}
        href={"/mcp"}
      />
      {children}
      <CardRow
        icon={<IconRefreshDot size={20} />}
        title={t("mobile.preferences.clearLocalCache")}
        chevron={false}
        onClick={() => {
          queryClient.clear();
          notifications.show({
            color: "green",
            message: t("mobile.preferences.cacheClearedSuccess"),
          });
        }}
      />
    </>
  );
};

export { PreferencesMiscItems };
