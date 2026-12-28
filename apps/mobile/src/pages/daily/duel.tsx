import { AppPage } from "@/components/general/AppPage";
import { useTranslation } from "@repo/locales";
import { WordSearchDuelView } from "@repo/ui";

const DailyDuelPage = ({ duelId }: { duelId?: string }) => {
  const { t } = useTranslation();
  return (
    <AppPage title={t("navigation.daily")}>
      <WordSearchDuelView duelId={duelId} />
    </AppPage>
  );
};

export default DailyDuelPage;
