import { Browser } from "@capacitor/browser";
import { useTranslation } from "@repo/locales";
import { McpGuideScreen, TitleAiIcon } from "@repo/ui";
import { AppPage } from "@/components/general/AppPage";

export default function McpPage() {
  const { t } = useTranslation();
  return (
    <AppPage titleIcon={TitleAiIcon} title={t("mcp.title")} withSearch={false}>
      <McpGuideScreen
        openExternal={async (url) => {
          await Browser.open({ url });
        }}
      />
    </AppPage>
  );
}
