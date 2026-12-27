import { Button, Text, Title } from "@mantine/core";
import { useTranslation } from "@repo/locales";
import { IconRefresh } from "@tabler/icons-react";
import { Link } from "#@/util/link";

interface Props {
  onRetry: () => void;
  retrying?: boolean;
  backHref: string;
  backLabel: string;
}

/** A cartridge out of its slot, in the pixel style of the hub's illustrations. */
const UnpluggedCartridge = () => (
  <div aria-hidden className={"w-full max-w-xl"}>
    <svg
      viewBox="0 0 384 192"
      fill="none"
      focusable="false"
      shapeRendering="crispEdges"
      className={"mx-auto block h-40 w-full sm:h-48"}
    >
      <path
        d="M160 112h64v8h-64zM160 120h8v8h-8zM176 120h8v8h-8zM192 120h8v8h-8zM208 120h16v8h-16zM152 152h80v8h-80zM248 168h40v8h-40z"
        className="fill-brand-9"
      />
      <path
        d="M144 16h96v8h-96zM136 24h112v8h-112zM304 24h8v8h-8zM136 32h16v8h-16zM232 32h16v8h-16zM136 40h16v8h-16zM232 40h16v8h-16zM136 48h16v8h-16zM168 48h48v8h-48zM232 48h16v8h-16zM136 56h16v8h-16zM232 56h16v8h-16zM88 64h8v8h-8zM136 64h16v8h-16zM232 64h16v8h-16zM136 72h16v8h-16zM232 72h16v8h-16zM136 80h112v8h-112zM136 88h112v8h-112zM136 96h112v8h-112zM144 104h96v8h-96zM40 112h8v8h-8zM72 152h80v8h-80zM232 152h80v8h-80zM72 160h240v8h-240zM72 168h24v8h-24zM112 168h8v8h-8zM136 168h112v8h-112zM288 168h24v8h-24zM72 176h240v8h-240z"
        className="fill-brand-7"
      />
      <path
        d="M56 32h8v8h-8zM152 32h80v8h-80zM152 40h8v8h-8zM224 40h8v8h-8zM152 48h8v8h-8zM224 48h8v8h-8zM280 48h8v8h-8zM152 56h8v8h-8zM224 56h8v8h-8zM152 64h80v8h-80zM152 72h80v8h-80zM352 136h8v8h-8zM80 144h224v8h-224zM120 168h16v8h-16z"
        className="fill-brand-5"
      />
      <path
        d="M160 40h64v8h-64zM160 48h8v8h-8zM216 48h8v8h-8zM160 56h64v8h-64zM328 72h8v8h-8zM104 104h8v8h-8zM272 104h8v8h-8zM112 112h8v8h-8zM264 112h8v8h-8zM120 120h8v8h-8zM168 120h8v8h-8zM184 120h8v8h-8zM200 120h8v8h-8zM256 120h8v8h-8zM96 128h8v8h-8zM280 128h8v8h-8zM96 168h16v8h-16z"
        className="fill-brand-3"
      />
    </svg>
  </div>
);

/**
 * Shown when the Daily API can't be reached.
 */
const DailyErrorState = ({
  onRetry,
  retrying,
  backHref,
  backLabel,
}: Props) => {
  const { t } = useTranslation();

  return (
    <div
      role={"alert"}
      className={
        "flex min-h-[calc(100dvh-var(--app-shell-header-height,0px)-14rem)] w-full flex-col items-center justify-center gap-4 px-4 py-4 text-center"
      }
    >
      <UnpluggedCartridge />
      <div className={"flex w-full max-w-xl flex-col items-center gap-3"}>
        <Title order={2} className={"text-2xl sm:text-3xl"}>
          {t("daily.fetchError")}
        </Title>
        <Text c={"dimmed"}>{t("daily.fetchErrorDescription")}</Text>
        <div
          className={
            "mt-3 flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:gap-3"
          }
        >
          <Button
            size={"md"}
            radius={10}
            leftSection={<IconRefresh size={18} />}
            loading={retrying}
            onClick={onRetry}
          >
            {t("actions.retry")}
          </Button>
          <Button
            component={Link}
            href={backHref}
            variant={"default"}
            size={"md"}
            radius={10}
          >
            {backLabel}
          </Button>
        </div>
      </div>
    </div>
  );
};

export { DailyErrorState };
