import React from "react";
import { useRouter } from "next/router";
import { useTranslation } from "@repo/locales";
import { GameDuelView } from "@repo/ui";
import { OpenGraph } from "@/components/general/OpenGraph";

const DailyGameDuelPage = () => {
    const { t } = useTranslation();
    const { query } = useRouter();

    return (
        <>
            <OpenGraph title={`${t("daily.duel.games.title")} - GameNode Daily`} description={t("daily.duel.games.description")} />
            <GameDuelView initialMode={query.mode as string | undefined} />
        </>
    );
};

export default DailyGameDuelPage;
