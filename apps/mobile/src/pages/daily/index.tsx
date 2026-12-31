import { AppPage } from "@/components/general/AppPage";
import { useTranslation } from "@repo/locales";
import { DailyHomeView, TitleDailyIcon } from "@repo/ui";

const DailyPage = () => {
  const { t } = useTranslation();
  return (
    <AppPage titleIcon={TitleDailyIcon} title={t("navigation.daily")}>
      <DailyHomeView />
    </AppPage>
  );
};

export default DailyPage;
