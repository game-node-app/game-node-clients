import type { ReactNode } from "react";
import { Skeleton } from "@mantine/core";
import { useTranslation } from "@repo/locales";
import { GuildAccessResponseDto, GuildContractDto } from "@repo/wrapper/server";
import { useUserId } from "#@/components/auth/hooks/useUserId";
import { useClaimGuildContract } from "#@/components/guild/hooks/useClaimGuildContract";
import { useGuildAccess } from "#@/components/guild/hooks/useGuildAccess";
import { useGuildOverview } from "#@/components/guild/hooks/useGuildOverview";
import { GuildFonts } from "#@/components/guild/scene/GuildFonts";
import { GuildIcon } from "#@/components/guild/scene/GuildIcon";
import {
  LinaSprite,
  type LinaPose,
} from "#@/components/guild/scene/LinaSprite";
import { PixelButton } from "#@/components/guild/scene/PixelButton";
import { formatGuildXp, getQuestCopy } from "#@/components/guild/util";
import { useLibrarySummary } from "#@/components/library/hooks/useLibrarySummary";
import { cn, Link } from "#@/util";
import guildStyles from "../../../guild/guild.module.css";
import cardStyles from "./guildHome.module.css";
import {
  formatHomeV5GuildContractProgress,
  getHomeV5GuildFirstShelfProgress,
  getHomeV5GuildProgressBlocks,
  HOME_V5_GUILD_FIRST_VISIT_GAMES,
  HOME_V5_GUILD_PROGRESS_BLOCKS,
  HOME_V5_GUILD_VISITOR_EXAMPLES,
  pickHomeV5GuildContracts,
  resolveHomeV5GuildState,
  type HomeV5GuildState,
} from "./guildHomeModel";

export type HomeV5GuildLayout = "web" | "mobile";

export interface HomeV5GuildProps {
  layout: HomeV5GuildLayout;
}

const widthClassFor = (layout: HomeV5GuildLayout) =>
  layout === "web" ? "w-[336px] max-w-full" : "w-full";

function toLinaPose(pose: string | null | undefined): LinaPose {
  return pose === "happy" ? "happy" : "neutral";
}

function GuildSkeleton({ layout }: HomeV5GuildProps) {
  return (
    <Skeleton
      height={280}
      radius={12}
      className={widthClassFor(layout)}
      data-slot="home-v5-guild-skeleton"
    />
  );
}

interface GuildCardShellProps {
  layout: HomeV5GuildLayout;
  state: HomeV5GuildState;
  pose: LinaPose;
  children: ReactNode;
}

function GuildCardShell({
  layout,
  state,
  pose,
  children,
}: GuildCardShellProps) {
  const { t } = useTranslation();

  return (
    <section
      data-gn-artwork=""
      data-slot="home-v5-guild"
      data-state={state}
      aria-label={t("guild.header.title")}
      className={cn(guildStyles.root, cardStyles.card, widthClassFor(layout))}
    >
      <GuildFonts />
      <div className={cardStyles.header}>
        <span className={cardStyles.counter} aria-hidden="true" />
        <span className={cardStyles.counterShadow} aria-hidden="true" />
        <div className={cardStyles.sign}>
          <GuildIcon name="shield" size={22} />
          <span className={cardStyles.signText}>{t("guild.header.title")}</span>
        </div>
        <div className={cardStyles.lina}>
          <LinaSprite pose={pose} isTalking={false} scale={1.5} />
        </div>
      </div>
      <div className={cardStyles.orders}>
        <div className={cardStyles.list}>{children}</div>
      </div>
    </section>
  );
}

interface GuildLinkBarProps {
  href: string;
  label: string;
}

function GuildLinkBar({ href, label }: GuildLinkBarProps) {
  return (
    <Link href={href} className={cardStyles.linkBar}>
      {label}
    </Link>
  );
}

interface GuildParchmentProps {
  children: ReactNode;
  ready?: boolean;
  contractId?: string;
}

function GuildParchment({
  children,
  ready = false,
  contractId,
}: GuildParchmentProps) {
  return (
    <div
      className={cn(cardStyles.parchment, ready && cardStyles.parchmentReady)}
      data-contract-ready={ready ? "true" : undefined}
      data-contract-id={contractId}
    >
      <span
        className={cn(cardStyles.pin, ready && cardStyles.pinReady)}
        aria-hidden="true"
      >
        <GuildIcon name="pin" size={16} />
      </span>
      {children}
    </div>
  );
}

interface OrderTitleProps {
  title: string;
}

function OrderTitle({ title }: OrderTitleProps) {
  return <h3 className={cardStyles.orderTitle}>{title}</h3>;
}

interface ContractRewardProps {
  xpReward: number;
  locale: string;
}

function ContractReward({ xpReward, locale }: ContractRewardProps) {
  const { t } = useTranslation();

  return (
    <span className={cardStyles.reward}>
      <GuildIcon name="coin" size={16} />
      <span className={cardStyles.rewardXp}>
        {t("guild.board.xpReward", {
          xp: formatGuildXp(xpReward, locale),
        })}
      </span>
    </span>
  );
}

interface ContractProgressProps {
  blocks: number;
  text: string;
  ariaLabel: string;
}

function ContractProgress({ blocks, text, ariaLabel }: ContractProgressProps) {
  return (
    <div className={cardStyles.progress}>
      <div
        role="progressbar"
        aria-label={ariaLabel}
        aria-valuemin={0}
        aria-valuemax={HOME_V5_GUILD_PROGRESS_BLOCKS}
        aria-valuenow={blocks}
        className={cardStyles.progressBar}
      >
        {Array.from({ length: HOME_V5_GUILD_PROGRESS_BLOCKS }, (_, index) => (
          <span
            key={index}
            aria-hidden="true"
            className={cn(
              cardStyles.progressBlock,
              index < blocks
                ? cardStyles.progressBlockOn
                : cardStyles.progressBlockOff,
            )}
          />
        ))}
      </div>
      <span className={cardStyles.progressText}>{text}</span>
    </div>
  );
}

interface GuildOrderProps {
  contract: GuildContractDto;
  ready: boolean;
  isClaiming: boolean;
  onClaim: (contractId: string) => void;
}

function GuildOrder({ contract, ready, isClaiming, onClaim }: GuildOrderProps) {
  const { t, i18n } = useTranslation();
  const locale = i18n.resolvedLanguage || i18n.language || "en";
  const copy = getQuestCopy(contract, t, locale);
  const progress = formatHomeV5GuildContractProgress(contract, locale);
  const progressText =
    progress.unit === "hours"
      ? t("home.v5.guild.contract.progressHours", {
          current: progress.current,
          target: progress.target,
        })
      : t("home.v5.guild.contract.progressCount", {
          current: progress.current,
          target: progress.target,
        });

  return (
    <GuildParchment ready={ready} contractId={contract.id}>
      <div className={cardStyles.orderHeader}>
        <OrderTitle title={copy.title} />
        <ContractReward xpReward={contract.xpReward} locale={locale} />
      </div>
      {copy.description ? (
        <p className={cardStyles.description}>{copy.description}</p>
      ) : null}
      {ready ? (
        <div className={cardStyles.delivery}>
          <div className={cardStyles.stampSpace}>
            <span className={cardStyles.stamp}>
              <span className={cardStyles.stampText}>
                {t("home.v5.guild.readyStamp")}
              </span>
            </span>
          </div>
          <PixelButton
            size="md"
            variant="primary"
            disabled={isClaiming}
            onClick={() => onClaim(contract.id)}
          >
            {t("home.v5.guild.actions.claim")}
          </PixelButton>
        </div>
      ) : (
        <ContractProgress
          blocks={progress.blocks}
          text={progressText}
          ariaLabel={t("home.v5.guild.contract.progressLabel")}
        />
      )}
    </GuildParchment>
  );
}

function GuildVisitorCard({ layout }: HomeV5GuildProps) {
  const { t, i18n } = useTranslation();
  const locale = i18n.resolvedLanguage || i18n.language || "en";

  return (
    <GuildCardShell layout={layout} state="visitor" pose="neutral">
      {HOME_V5_GUILD_VISITOR_EXAMPLES.map((example) => {
        const copy = getQuestCopy(
          { templateKey: example.templateKey },
          t,
          locale,
        );

        return (
          <GuildParchment key={example.templateKey}>
            <div className={cardStyles.orderHeader}>
              <OrderTitle title={copy.title} />
              <ContractReward xpReward={example.xpReward} locale={locale} />
            </div>
            {copy.description ? (
              <p className={cardStyles.description}>{copy.description}</p>
            ) : null}
          </GuildParchment>
        );
      })}
      <GuildLinkBar
        href="/guild"
        label={t("home.v5.guild.actions.knowGuild")}
      />
    </GuildCardShell>
  );
}

interface GuildFirstVisitCardProps extends HomeV5GuildProps {
  libraryTotal: number;
}

function GuildFirstVisitCard({
  layout,
  libraryTotal,
}: GuildFirstVisitCardProps) {
  const { t } = useTranslation();
  const current = getHomeV5GuildFirstShelfProgress(libraryTotal);
  const blocks = getHomeV5GuildProgressBlocks(
    current,
    HOME_V5_GUILD_FIRST_VISIT_GAMES,
  );

  return (
    <GuildCardShell layout={layout} state="firstVisit" pose="happy">
      <GuildParchment>
        <div className={cardStyles.orderHeader}>
          <OrderTitle title={t("home.v5.guild.firstVisit.title")} />
        </div>
        <p className={cardStyles.description}>
          {t("home.v5.guild.firstVisit.description")}
        </p>
        <ContractProgress
          blocks={blocks}
          text={t("home.v5.guild.firstVisit.progress", {
            current,
            target: HOME_V5_GUILD_FIRST_VISIT_GAMES,
          })}
          ariaLabel={t("home.v5.guild.firstVisit.progressLabel")}
        />
      </GuildParchment>
      <GuildLinkBar
        href="/guild"
        label={t("home.v5.guild.actions.knowGuild")}
      />
    </GuildCardShell>
  );
}

function GuildEmptyCard({
  layout,
  pose,
}: HomeV5GuildProps & { pose: LinaPose }) {
  const { t } = useTranslation();

  return (
    <GuildCardShell layout={layout} state="none" pose={pose}>
      <GuildParchment>
        <div className={cardStyles.orderHeader}>
          <OrderTitle title={t("home.v5.guild.empty.title")} />
        </div>
        <p className={cardStyles.description}>
          {t("home.v5.guild.empty.description")}
        </p>
      </GuildParchment>
      <GuildLinkBar
        href="/guild"
        label={t("home.v5.guild.actions.viewOrders")}
      />
    </GuildCardShell>
  );
}

interface GuildContractsCardProps extends HomeV5GuildProps {
  state: "ready" | "active";
  pose: LinaPose;
  contracts: GuildContractDto[];
}

function GuildContractsCard({
  layout,
  state,
  pose,
  contracts,
}: GuildContractsCardProps) {
  const { t } = useTranslation();
  const claim = useClaimGuildContract();
  const visibleContracts = pickHomeV5GuildContracts(contracts, state);

  return (
    <GuildCardShell layout={layout} state={state} pose={pose}>
      {visibleContracts.map((contract) => (
        <GuildOrder
          key={contract.id}
          contract={contract}
          ready={contract.status === GuildContractDto.status.READY_TO_CLAIM}
          isClaiming={claim.isPending}
          onClaim={(contractId) => claim.mutate(contractId)}
        />
      ))}
      <GuildLinkBar
        href="/guild"
        label={t("home.v5.guild.actions.openTavern")}
      />
    </GuildCardShell>
  );
}

function GuildWithContracts({ layout }: HomeV5GuildProps) {
  const overview = useGuildOverview();

  if (overview.isLoading) return <GuildSkeleton layout={layout} />;
  if (overview.isError || !overview.data) return null;

  const contracts = overview.data.activeContracts ?? [];
  const state = resolveHomeV5GuildState({
    signedIn: true,
    hasAccess: true,
    libraryTotal: HOME_V5_GUILD_FIRST_VISIT_GAMES,
    activeContracts: contracts,
  });
  const pose = toLinaPose(overview.data.lina?.pose);

  if (state === "ready" || state === "active") {
    return (
      <GuildContractsCard
        layout={layout}
        state={state}
        pose={pose}
        contracts={contracts}
      />
    );
  }

  if (state === "none") {
    return <GuildEmptyCard layout={layout} pose={pose} />;
  }

  return null;
}

function SignedInGuild({
  layout,
  userId,
}: HomeV5GuildProps & { userId: string }) {
  const library = useLibrarySummary({ ownerId: userId, enabled: !!userId });

  if (library.isLoading) return <GuildSkeleton layout={layout} />;
  if (library.isError || !library.data) return null;

  const total = library.data.total ?? 0;
  if (total < HOME_V5_GUILD_FIRST_VISIT_GAMES) {
    return <GuildFirstVisitCard layout={layout} libraryTotal={total} />;
  }

  return <GuildWithContracts layout={layout} />;
}

/**
 * "Home v4 / Guilda" reused in Home V5 (side column on web, content section on
 * mobile). Five states, first match wins: guest (only when Guild access is
 * `public`), first visit (< 5 shelf games), ready to turn in, active
 * contracts, no contract. Hides itself for guests during the `supporters`
 * phase, for signed-in users without Guild access and on read errors.
 * `useGuildOverview` is only mounted from the signed-in subtree, never for
 * guests; the visitor examples come from translations.
 */
export function HomeV5Guild({ layout }: HomeV5GuildProps) {
  const userId = useUserId();
  const access = useGuildAccess();

  if (!userId) {
    if (access.data?.mode === GuildAccessResponseDto.mode.PUBLIC) {
      return <GuildVisitorCard layout={layout} />;
    }
    return null;
  }

  if (access.isLoading) return <GuildSkeleton layout={layout} />;
  if (access.isError || access.data?.hasAccess !== true) return null;

  return <SignedInGuild layout={layout} userId={userId} />;
}
