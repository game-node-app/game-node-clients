import { HeaderSearchButton } from "@/components/general/header/HeaderSearchButton.tsx";
import { QueryProgressBar } from "@/components/general/QueryProgressBar";
import { ScrollableIonContent } from "@/components/general/ScrollableIonContent.tsx";
import { IonViewActiveProvider } from "@/components/general/hooks/useIonViewActive";
import {
  IonBackButton,
  IonButton,
  IonButtons,
  IonHeader,
  IonPage,
  IonTitle,
  IonToolbar,
  useIonRouter,
  useIonViewWillEnter,
} from "@ionic/react";
import { openMainMenu } from "@/util/closeMainMenu";
import {
  authClient,
  ErrorBoundaryFallback,
  type TitleIconProps,
  UserAvatar,
  useUserId,
} from "@repo/ui";
import { useTranslation } from "@repo/locales";
import React, { PropsWithChildren } from "react";
import { ErrorBoundary } from "react-error-boundary";

interface Props extends PropsWithChildren {
  withSearch?: boolean;
  /**
   * The title of the page. <br>
   * Usually doesn't work well with the search button.
   */
  title?: string;
  /** Title icon drawn before the title. */
  titleIcon?: React.ComponentType<TitleIconProps>;
  /**
   * Optional second line under the title (the company games screen shows the
   * company name there, design E-M2).
   */
  subtitle?: string;
  /**
   * If a menu button should be displayed. <br>
   * If 'false', a back button will be displayed instead (if available).
   * @default false
   */
  withMenuButton?: boolean;
  /** Replaces the menu button and the title at the start of the toolbar. */
  startContent?: React.ReactNode;
  /**
   * Forces the back button, even on pages that would otherwise show the menu
   * button. Useful for screens reached from a tab through a stack push.
   * @default false
   */
  withBackButton?: boolean;
  contentProps?: React.ComponentProps<typeof ScrollableIonContent>;
  /** Extra toolbar buttons at the end, before the search button. */
  endButtons?: React.ReactNode;
  /**
   * Shows fullscreen content through the toolbar. "media" overlays the header
   * on full-bleed artwork instead: no bar or title, and the buttons sit on
   * round media-scrim chips (the game page hero).
   * @default false
   */
  transparentHeader?: boolean | "media";
  /**
   * Replaces the Ionic toolbar with a custom topbar (Home V5 mobile). The
   * topbar floats over the page content, edge to edge, under the status bar;
   * the page adds its own top padding for it.
   */
  topbar?: React.ReactNode;
}

/**
 * Component that renders an app page with a header and a content.
 * The content is our custom version of IonContent, named @{ScrollableIonContent}
 */
const AppPage = ({
  withMenuButton = false,
  startContent,
  withBackButton = false,
  withSearch = true,
  title,
  titleIcon: TitleIcon,
  subtitle,
  contentProps,
  endButtons,
  transparentHeader = false,
  topbar,
  children,
}: Props) => {
  const userId = useUserId();
  const { t } = useTranslation();
  const ionRouter = useIonRouter();
  const { isPending } = authClient.useSession();
  const signedOut = !isPending && userId == undefined;
  const overMedia = transparentHeader === "media";
  // Ionic keeps tab pages mounted, so the title icon is remounted on each visit
  // to play its entrance again.
  const [visit, setVisit] = React.useState(0);
  useIonViewWillEnter(() => setVisit((current) => current + 1));
  return (
    <IonPage>
      <IonHeader
        className={
          topbar != undefined
            ? "ion-no-border absolute inset-x-0 top-0 z-20"
            : overMedia
              ? "ion-no-border gn-media-header absolute inset-x-0 top-0 z-20"
              : "ion-no-border relative"
        }
      >
        {topbar != undefined ? (
          <div
            className={"w-full"}
            style={{ paddingTop: "var(--ion-safe-area-top, 0px)" }}
          >
            {topbar}
          </div>
        ) : (
          <IonToolbar
            style={
              overMedia
                ? {
                    "--background": "transparent",
                    "--color": "var(--gn-media-text)",
                    "--border-width": "0",
                  }
                : transparentHeader
                  ? { "--background": "transparent" }
                  : undefined
            }
          >
            <IonButtons slot={"start"}>
              {startContent ?? (withBackButton ? (
                <IonBackButton />
              ) : withMenuButton && signedOut ? (
                <IonButton
                  fill={"solid"}
                  color={"primary"}
                  shape={"round"}
                  className={"ion-margin-start"}
                  style={{
                    "--padding-start": "18px",
                    "--padding-end": "18px",
                    "--border-radius": "9999px",
                    "--box-shadow": "none",
                    height: "40px",
                    minWidth: "88px",
                    fontWeight: 700,
                    fontSize: "14px",
                    letterSpacing: "0.01em",
                    textTransform: "none",
                  }}
                  onClick={() => {
                    ionRouter.push("/m/auth", "forward");
                  }}
                >
                  {t("actions.loginCta")}
                </IonButton>
              ) : withMenuButton ? (
                <IonButton
                  onClick={() => {
                    openMainMenu().catch(console.error);
                  }}
                >
                  <UserAvatar userId={userId} size={32} radius={"xl"} />
                </IonButton>
              ) : (
                <IonBackButton />
              ))}
            </IonButtons>
            {title != undefined &&
              startContent == undefined &&
              !overMedia &&
              (subtitle ? (
                <IonTitle>
                  <span className="block truncate text-[17px] leading-[20px] font-semibold">
                    {title}
                  </span>
                  <span className="block truncate text-[12px] leading-[15px] font-normal text-dimmed-2">
                    {subtitle}
                  </span>
                </IonTitle>
              ) : (
                <IonTitle>
                  {TitleIcon ? (
                    <span className="inline-flex max-w-full items-center gap-2 align-middle">
                      <TitleIcon key={visit} size={24} />
                      <span className="truncate">{title}</span>
                    </span>
                  ) : (
                    title
                  )}
                </IonTitle>
              ))}
            {(withSearch || endButtons) && (
              <IonButtons slot={"end"}>
                {endButtons}
                {withSearch && <HeaderSearchButton />}
              </IonButtons>
            )}
          </IonToolbar>
        )}
        <QueryProgressBar />
      </IonHeader>
      <ScrollableIonContent className={"ion-padding"} {...contentProps}>
        <ErrorBoundary
          fallbackRender={({ error }) => (
            <ErrorBoundaryFallback error={error as Error} />
          )}
        >
          <IonViewActiveProvider>{children}</IonViewActiveProvider>
        </ErrorBoundary>
      </ScrollableIonContent>
    </IonPage>
  );
};

export { AppPage };
