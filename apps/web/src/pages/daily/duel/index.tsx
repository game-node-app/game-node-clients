import React from "react";
import { useTranslation } from "@repo/locales";
import { WordSearchDuelView } from "@repo/ui";
import { OpenGraph } from "@/components/general/OpenGraph";

const DailyDuelPage = () => {
    const { t } = useTranslation();

    return (
        <>
            <OpenGraph title={`${t("daily.duel.title")} - GameNode Daily`} description={t("daily.duel.description")} />
            <WordSearchDuelView />
        </>
    );
};

export default DailyDuelPage;
