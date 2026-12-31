import { AppPage } from "@/components/general/AppPage";
import { useTranslation } from "@repo/locales";
import { GameDuelView } from "@repo/ui";

const DailyGameDuelPage = ({
  duelId,
  initialMode,
}: {
  duelId?: string;
  initialMode?: string;
}) => {
  const { t } = useTranslation();
  return (
    <AppPage title={t("navigation.daily")}>
      <GameDuelView duelId={duelId} initialMode={initialMode} />
    </AppPage>
  );
};

export default DailyGameDuelPage;
