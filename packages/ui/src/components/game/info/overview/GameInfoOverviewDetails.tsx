import { useGame } from "#@/components/game/hooks/useGame";
import { useGameExternalStores } from "#@/components/game/hooks/useGameExternalStores";
import { DEFAULT_GAME_INFO_VIEW_DTO } from "#@/components/game/info/GameInfoView";
import { GameInfoExternalStores } from "#@/components/game/info/GameInfoExternalStores";
import { GameInfoPlatforms } from "#@/components/game/info/GameInfoPlatforms";
import { GamePanel } from "#@/components/game/info/layout/GamePanel";
import { getReleaseDay } from "#@/components/game/util/getLocalizedFirstReleaseDate";
import { getPlatformIconName } from "#@/components/wrapped/util/recapPlatform";
import { Link, getServerStoredIcon } from "#@/util";
import { useTranslation } from "@repo/locales";
import { useMediaQuery, useMounted } from "@mantine/hooks";
import { Game } from "@repo/wrapper/server";
import { ReactNode } from "react";

export interface GameInfoOverviewDetailsProps {
  gameId: number;
  className?: string;
}

/** Tailwind `lg`: from here the design shows names instead of icon lists. */
const DESKTOP_QUERY = "(min-width: 64em)";

/**
 * IGDB abbreviations that read poorly in the design's short platform list
 * (`XONE` would be shown as is), keyed by the API abbreviation.
 */
const PLATFORM_LABEL_OVERRIDES: Record<string, string> = {
  XONE: "Xbox One",
  XSX: "Xbox Series X|S",
  XSX_S: "Xbox Series X|S",
};

/** Store names the design shortens in the "Onde comprar" row. */
const STORE_LABEL_OVERRIDES: Record<string, string> = {
  "PlayStation Store": "PS Store",
  "Microsoft Store": "Microsoft",
  "Epic Games Store": "Epic Games",
  "Xbox Game Pass Cloud": "Game Pass",
  "Amazon Games": "Amazon",
};

const getStoreLabel = (storeName: string | null | undefined) =>
  storeName ? (STORE_LABEL_OVERRIDES[storeName] ?? storeName) : storeName;

/** Short label of the "Onde jogar" row (abbreviation, e.g. `PS4`, `PC`). */
const getPlatformLabel = (platform: {
  name: string;
  abbreviation?: string | null;
}) => {
  const abbreviation = platform.abbreviation;
  if (!abbreviation) return platform.name;
  return PLATFORM_LABEL_OVERRIDES[abbreviation] ?? abbreviation;
};

interface DetailsRowProps {
  label: string;
  children: ReactNode;
  className?: string;
}

/**
 * One "Detalhes" row: label above the value on desktop, label and value on the
 * same line on mobile, always separated by a line.
 */
function DetailsRow({ label, children, className }: DetailsRowProps) {
  return (
    <div
      className={`flex items-center justify-between gap-3 border-b border-solid border-line pb-2 lg:flex-col lg:items-start lg:gap-1.5 lg:pb-3 ${className ?? ""}`}
      data-slot="overview-details-row"
    >
      <span className="shrink-0 text-[12px] text-dimmed-1 lg:leading-[14px] lg:font-medium">
        {label}
      </span>
      <div className="min-w-0 text-right text-[13px] font-medium text-foreground lg:w-full lg:text-left lg:text-[14px] lg:leading-4">
        {children}
      </div>
    </div>
  );
}

function getCompanies(
  game: Game | null | undefined,
  role: "developer" | "publisher",
) {
  return (game?.involvedCompanies ?? [])
    .filter((involved) => involved[role])
    .map((involved) => involved.company)
    .filter((company) => !!company?.name);
}

/**
 * Companies of a credit line. Each one links to its company page, opening the
 * matching role filter (design E-E1/E-E2 of the company page).
 */
function CompanyLinks({
  companies,
  role,
}: {
  companies: ReturnType<typeof getCompanies>;
  role: "developer" | "publisher";
}) {
  if (companies.length === 0) return null;
  return (
    <>
      {companies.map((company, index) => (
        <span key={`${company.id}-${index}`}>
          {index > 0 && ", "}
          {company.slug ? (
            <Link
              href={`/company/${company.id}/${company.slug}?role=${role}`}
              className="underline-offset-2 hover:underline"
            >
              {company.name}
            </Link>
          ) : (
            company.name
          )}
        </span>
      ))}
    </>
  );
}

/**
 * "Detalhes" side panel: release date, developer, publisher, where to play and
 * where to buy. Platform and store names are shown on desktop, icons only on
 * mobile, as the design.
 */
export function GameInfoOverviewDetails({
  gameId,
  className,
}: GameInfoOverviewDetailsProps) {
  const { t } = useTranslation();
  // The compact platform/store lists are the mobile design: on desktop they are
  // hidden by CSS, so mounting them would only fire their icon requests.
  // `useMounted` keeps the server and the first client render identical.
  const isDesktop = useMediaQuery(DESKTOP_QUERY, false);
  const mounted = useMounted();
  const showCompactLists = mounted && !isDesktop;
  const game = useGame(gameId, DEFAULT_GAME_INFO_VIEW_DTO).data;
  // Stores without a name or icon have nothing to show (the icon-only list
  // skips them too).
  const stores = (useGameExternalStores(gameId).data ?? []).filter(
    (store) => store.storeName != undefined && store.icon != undefined,
  );

  const releaseDate = game?.firstReleaseDate
    ? getReleaseDay(game.firstReleaseDate).format("DD/MM/YYYY")
    : undefined;
  const developers = getCompanies(game, "developer");
  const publishers = getCompanies(game, "publisher");
  const platforms = game?.platforms ?? [];

  return (
    <div className={className} data-slot="overview-details">
      <GamePanel
        title={t("game.page.overview.details")}
        contentClassName="gap-3"
      >
        {releaseDate != undefined && (
          <DetailsRow label={t("game.details.launchDate")}>
            {releaseDate}
          </DetailsRow>
        )}
        {developers.length > 0 && (
          <DetailsRow label={t("game.page.overview.detailDeveloper")}>
            <CompanyLinks companies={developers} role="developer" />
          </DetailsRow>
        )}
        {publishers.length > 0 && (
          <DetailsRow label={t("game.page.overview.detailPublisher")}>
            <CompanyLinks companies={publishers} role="publisher" />
          </DetailsRow>
        )}

        {platforms.length > 0 && (
          <DetailsRow label={t("game.details.whereToPlay")}>
            {showCompactLists && (
              <div className="flex justify-end lg:hidden">
                <GameInfoPlatforms
                  gameId={gameId}
                  withNotAvailableText={false}
                  iconsProps={{ w: 18, h: 18 }}
                  className="gap-2.5"
                />
              </div>
            )}
            <div className="hidden flex-wrap items-center gap-3.5 lg:flex">
              {platforms.map((platform) => {
                const iconName = getPlatformIconName(platform.name);
                return (
                  <span
                    key={platform.id}
                    className="flex items-center gap-1.5"
                    data-slot="overview-detail-platform"
                  >
                    {iconName != undefined && (
                      <img
                        src={getServerStoredIcon(iconName)}
                        alt=""
                        className="size-[18px] object-contain"
                      />
                    )}
                    <span className="text-[13px] font-normal text-dimmed-2">
                      {getPlatformLabel(platform)}
                    </span>
                  </span>
                );
              })}
            </div>
          </DetailsRow>
        )}

        {stores.length > 0 && (
          <DetailsRow label={t("game.details.whereToBuy")}>
            {showCompactLists && (
              <div className="flex justify-end lg:hidden">
                <GameInfoExternalStores
                  gameId={gameId}
                  iconsProps={{ w: 18, h: 18 }}
                  className="gap-2.5"
                />
              </div>
            )}
            <div className="hidden flex-wrap items-center gap-3.5 lg:flex">
              {stores.map((store) => {
                return (
                  <a
                    key={store.id}
                    href={store.url}
                    target={"_blank"}
                    rel="noreferrer"
                    className="flex items-center gap-1.5"
                    data-slot="overview-detail-store"
                  >
                    {store.icon != undefined && (
                      <img
                        src={getServerStoredIcon(store.icon)}
                        alt=""
                        className="size-[18px] object-contain"
                      />
                    )}
                    <span className="text-[13px] font-normal text-dimmed-2">
                      {getStoreLabel(store.storeName)}
                    </span>
                  </a>
                );
              })}
            </div>
          </DetailsRow>
        )}
      </GamePanel>
    </div>
  );
}
