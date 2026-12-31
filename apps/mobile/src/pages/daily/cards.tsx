import { AppPage } from "@/components/general/AppPage";
import { useTranslation } from "@repo/locales";
import { DailyCardsView, TitleDailyIcon } from "@repo/ui";

const DailyCardsPage = () => {
  const { t } = useTranslation();
  return (
    <AppPage titleIcon={TitleDailyIcon} title={t("navigation.daily")}>
      <DailyCardsView />
    </AppPage>
  );
};

export default DailyCardsPage;
