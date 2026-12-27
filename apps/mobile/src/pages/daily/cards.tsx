import { AppPage } from "@/components/general/AppPage";
import { useTranslation } from "@repo/locales";
import { DailyCardsView } from "@repo/ui";

const DailyCardsPage = () => {
  const { t } = useTranslation();
  return (
    <AppPage title={t("navigation.daily")}>
      <DailyCardsView />
    </AppPage>
  );
};

export default DailyCardsPage;
