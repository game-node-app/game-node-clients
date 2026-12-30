import React from "react";
import { useRouter } from "next/router";
import { useTranslation } from "@repo/locales";
import { WordSearchDuelView } from "@repo/ui";
import { OpenGraph } from "@/components/general/OpenGraph";

const DailyDuelMatchPage = () => {
    const { t } = useTranslation();
    const { query } = useRouter();

    return (
        <>
            <OpenGraph title={`${t("daily.duel.title")} - GameNode Daily`} description={t("daily.duel.description")} />
            <WordSearchDuelView duelId={query.id as string | undefined} />
        </>
    );
};

export default DailyDuelMatchPage;
