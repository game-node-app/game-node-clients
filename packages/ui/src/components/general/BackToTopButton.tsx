import { useOnMobilePlatform, useScrollPosition } from "#@/components";
import { useHooks } from "#@/context";
import { ActionIcon, Affix, Transition } from "@mantine/core";
import { IconArrowUp } from "@tabler/icons-react";

/**
 * Bottom offset on mobile. Floating actions sit in a bottom-end column above
 * the app's tab bar (64px tall, 8px above the safe area — see
 * `apps/mobile/src/components/globals.css`), which is why they use `88px`.
 * The back-to-top control is content chrome, so it stacks above the page's own
 * action (56px, the tallest FAB) with the same 16px gap, instead of sharing
 * that slot and covering it — e.g. the "send capture" button on the profile.
 */
const MOBILE_BOTTOM = "calc(160px + env(safe-area-inset-bottom))";
/** Base floating slot above the tab bar, for pages without their own action. */
const MOBILE_FLOATING_BOTTOM = "calc(88px + env(safe-area-inset-bottom))";

const useAlwaysActive = () => true;

interface BackToTopButtonProps {
  /**
   * Stack above the page's floating action slot. Pages with no FAB (Home V5)
   * can pass `false` to sit in the base slot directly above the tab bar.
   * @default true
   */
  stackAboveFab?: boolean;
}

const BackToTopButton = ({ stackAboveFab = true }: BackToTopButtonProps) => {
  const onMobilePlatform = useOnMobilePlatform();
  /**
   * Ionic keeps every visited page mounted, so a page that is no longer on
   * screen must not keep its own floating controls. The hook never changes for
   * the lifetime of an app, keeping the hook order stable.
   */
  const { useIsViewActive } = useHooks();
  const isViewActive = (useIsViewActive ?? useAlwaysActive)();
  const [scroll, scrollTo] = useScrollPosition();

  const button = (
    <Transition transition="slide-up" mounted={isViewActive && scroll.y > 0}>
      {(transitionStyles) => (
        <ActionIcon
          size={"lg"}
          style={transitionStyles}
          onClick={() =>
            scrollTo({
              y: 0,
              duration: 500,
            })
          }
        >
          <IconArrowUp size={25} />
        </ActionIcon>
      )}
    </Transition>
  );

  if (onMobilePlatform) {
    /**
     * Rendered inside the page instead of through `Affix`, which portals to
     * `document.body`. The portal sits outside the Ionic page, so it escapes
     * the `.ion-page-hidden` boundary that hides cached pages and would stay on
     * screen over whatever page comes next.
     */
    return (
      <div
        data-slot={"back-to-top-button"}
        className={"fixed right-4 z-30"}
        style={{
          bottom: stackAboveFab ? MOBILE_BOTTOM : MOBILE_FLOATING_BOTTOM,
        }}
      >
        {button}
      </div>
    );
  }

  return <Affix position={{ bottom: 20, right: 20 }}>{button}</Affix>;
};

export { BackToTopButton };
