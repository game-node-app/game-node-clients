import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "@repo/locales";
import {
  ConnectionsService,
  UserConnectionDto,
  type FindAvailableConnectionsResponseDto,
} from "@repo/wrapper/server";
import { useUserId } from "#@/components/auth/hooks/useUserId";
import { getHomeV5StoreLabelKey } from "#@/components/home/v5/hero/heroFormat";
import { useAuthPath } from "#@/context";
import { cn, Link } from "#@/util";
import type { V5Layout } from "../shared";

export interface HomeV5BringGamesProps {
  layout: V5Layout;
}

/**
 * "Traga seus jogos" (visitor main column of W2/W2b; M2/M2b section 7). Value
 * proposition plus the importer-viable store chips and a neutral CTA that
 * opens sign-up and returns to the importer afterwards. Only rendered for
 * visitors; only stores with `isImporterViable` are listed.
 */
export function HomeV5BringGames({ layout }: HomeV5BringGamesProps) {
  const { t } = useTranslation();
  const userId = useUserId();
  const authPath = useAuthPath();
  const mobile = layout === "mobile";

  const availableQuery = useQuery({
    queryKey: ["connections", "available"],
    queryFn: () =>
      ConnectionsService.connectionsControllerFindAvailableConnectionsV1(),
    enabled: !userId,
    retry: false,
  });

  if (userId) return null;

  const stores = (availableQuery.data ?? []).filter(
    (provider: FindAvailableConnectionsResponseDto) =>
      provider.isImporterViable,
  );

  const href = `${authPath}?redirectTo=${encodeURIComponent("/importer")}`;

  return (
    <section
      aria-label={t("home.v5.main.bringGames.title")}
      data-slot="home-v5-bring-games"
      className={cn(
        "flex w-full overflow-hidden border border-solid border-line bg-paper-1",
        mobile
          ? "flex-col items-start gap-3 rounded-2xl px-4 py-[18px]"
          : "items-center gap-8 rounded-xl px-6 py-[22px]",
      )}
    >
      <div className={"flex min-w-0 flex-1 flex-col gap-3"}>
        <div className={"flex flex-col gap-1 leading-[1.4]"}>
          <p
            className={cn(
              "m-0 font-semibold text-foreground",
              mobile ? "text-[17px]" : "text-[18px]",
            )}
          >
            {t("home.v5.main.bringGames.title")}
          </p>
          <p className={"m-0 text-[14px] text-subtle"}>
            {t("home.v5.main.bringGames.description")}
          </p>
        </div>

        {stores.length > 0 && (
          <div className={"flex flex-wrap items-center gap-2"}>
            {stores.map((store) => (
              <span
                key={store.type}
                className={
                  "inline-flex items-center rounded-full border border-solid border-line bg-paper-8 px-3 py-1.5 text-[13px] font-medium leading-[1.4] whitespace-nowrap text-foreground"
                }
              >
                {t(
                  getHomeV5StoreLabelKey(
                    store.type as unknown as UserConnectionDto.type,
                  ),
                )}
              </span>
            ))}
          </div>
        )}
      </div>

      <Link
        href={href}
        absolute
        className={cn(
          "inline-flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-lg bg-foreground/[0.12] px-[18px] text-[14px] font-semibold leading-[1.4] whitespace-nowrap text-foreground no-underline transition-colors hover:bg-foreground/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus",
          mobile && "w-full",
        )}
      >
        {t("home.v5.main.bringGames.cta")}
      </Link>
    </section>
  );
}
