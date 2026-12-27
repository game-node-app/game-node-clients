import React from "react";
import { useTranslation } from "@repo/locales";
import { DailyCardsView } from "@repo/ui";
import { OpenGraph } from "@/components/general/OpenGraph";

const DailyCardsPage = () => {
  const { t } = useTranslation();

  return (
    <>
      <OpenGraph
        title={`${t("daily.cards.title")} - GameNode Daily`}
        description={t("seo.daily.description")}
      />
      <DailyCardsView />
    </>
  );
};

export default DailyCardsPage;
