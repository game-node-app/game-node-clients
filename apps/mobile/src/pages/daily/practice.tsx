import { AppPage } from "@/components/general/AppPage";
import { useTranslation } from "@repo/locales";
import { getTabAwareHref } from "@/util/getTabAwareHref";
import { DailyPracticeView, isDailyPracticeMode, TitleDailyIcon } from "@repo/ui";
import { Redirect } from "react-router-dom";

interface Props {
  mode: string;
}

const DailyPracticePage = ({ mode }: Props) => {
  const { t } = useTranslation();
  // Practice exists for Cover, Specs and the word search.
  if (!isDailyPracticeMode(mode)) {
    return <Redirect to={getTabAwareHref("/daily")} />;
  }

  return (
    <AppPage titleIcon={TitleDailyIcon} title={t("navigation.daily")}>
      <DailyPracticeView mode={mode} />
    </AppPage>
  );
};

export default DailyPracticePage;
