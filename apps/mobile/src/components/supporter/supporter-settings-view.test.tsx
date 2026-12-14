// @vitest-environment jsdom
import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { MantineProvider } from "@mantine/core";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ApiError } from "@repo/wrapper/server";
import {
  DEFAULT_MANTINE_THEME,
  UIProvider,
  type UIHookRegistry,
} from "@repo/ui";
import { DEFAULT_SUPPORTER_PREFERENCES } from "../../../../../packages/ui/src/components/supporter/perks/supporterPerks";
import { SupporterSettingsView } from "../../../../../packages/ui/src/components/supporter/settings/SupporterSettingsView";
import { PENDING_CHECKOUT_STORAGE_KEY } from "../../../../../packages/ui/src/components/supporter/util/supporterCheckoutPending";
import { setAnalyticsSink } from "../../../../../packages/ui/src/util/analytics";
import { setProjectContext } from "../../../../../packages/ui/src/util/projectContext";
import type {
  SupporterOffers,
  SupporterStatus,
} from "../../../../../packages/ui/src/components/supporter/types";

const mocks = vi.hoisted(() => ({
  userId: "user-1" as string | undefined,
  openExternalUrl: vi.fn(),
  redirectToAuth: vi.fn(),
  status: {
    data: undefined as SupporterStatus | undefined,
    error: null as unknown,
    isError: false,
    isLoading: false,
    isFetching: false,
    refetch: vi.fn(),
    invalidate: vi.fn(),
  },
  offers: {
    data: undefined as SupporterOffers | undefined,
    isLoading: false,
    isError: false,
    refetch: vi.fn(),
  },
  checkout: {
    mutate: vi.fn(),
    isPending: false,
  },
  profile: {
    data: undefined as Record<string, unknown> | undefined,
    isLoading: false,
    invalidate: vi.fn(),
  },
  actions: {
    actionError: null as string | null,
    cancelError: null as string | null,
    isPortalPending: false,
    isCancelPending: false,
    isRestorePending: false,
    isAnyPending: false,
    manageBilling: vi.fn(),
    restoreSubscription: vi.fn(),
    cancelSubscription: vi.fn(),
    clearActionError: vi.fn(),
    clearCancelError: vi.fn(),
    cancelOptions: undefined as { onCancelSuccess?: () => void } | undefined,
  },
}));

vi.mock("@repo/locales", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
  useI18nContext: () => ({ language: "en" }),
}));

vi.mock(
  "../../../../../packages/ui/src/components/supporter/hooks/useSupporterStatus",
  () => ({ useSupporterStatus: () => mocks.status }),
);
vi.mock(
  "../../../../../packages/ui/src/components/supporter/hooks/useSupporterOffers",
  () => ({ useSupporterOffers: () => mocks.offers }),
);
vi.mock(
  "../../../../../packages/ui/src/components/supporter/hooks/useSupporterCheckout",
  () => ({ useSupporterCheckout: () => mocks.checkout }),
);
vi.mock(
  "../../../../../packages/ui/src/components/supporter/hooks/useSupporterActions",
  () => ({
    useSupporterActions: (options?: { onCancelSuccess?: () => void }) => {
      mocks.actions.cancelOptions = options;

      return {
        portal: { isPending: mocks.actions.isPortalPending },
        cancel: { isPending: mocks.actions.isCancelPending },
        restore: { isPending: mocks.actions.isRestorePending },
        actionError: mocks.actions.actionError,
        cancelError: mocks.actions.cancelError,
        clearActionError: mocks.actions.clearActionError,
        clearCancelError: mocks.actions.clearCancelError,
        manageBilling: () => mocks.actions.manageBilling(),
        restoreSubscription: () => mocks.actions.restoreSubscription(),
        cancelSubscription: () => {
          mocks.actions.cancelSubscription();
          mocks.actions.cancelOptions?.onCancelSuccess?.();
        },
        isPortalPending: mocks.actions.isPortalPending,
        isCancelPending: mocks.actions.isCancelPending,
        isRestorePending: mocks.actions.isRestorePending,
        isAnyPending: mocks.actions.isAnyPending,
      };
    },
  }),
);
vi.mock(
  "../../../../../packages/ui/src/components/auth/hooks/useUserId",
  () => ({ useUserId: () => mocks.userId }),
);
vi.mock(
  "../../../../../packages/ui/src/components/auth/hooks/useRedirectToAuth",
  () => ({ useRedirectToAuth: () => mocks.redirectToAuth }),
);

// The perks settings render the real profile preview; keep it on the same
// public data the profile page uses without a network layer.
vi.mock(
  "../../../../../packages/ui/src/components/profile/hooks/useUserProfile",
  () => ({
    useUserProfile: () => mocks.profile,
  }),
);

vi.mock(
  "../../../../../packages/ui/src/components/connections/hooks/useOwnUserConnectionByType",
  () => ({
    useOwnUserConnectionByType: () => ({
      data: { id: "connection-1" },
      isSuccess: true,
      isError: false,
      error: null,
    }),
  }),
);
vi.mock(
  "../../../../../packages/ui/src/components/follow/hooks/useInfiniteFollowInfo",
  () => ({
    useInfiniteFollowInfo: () => ({
      data: { pages: [{ pagination: { totalItems: 3 } }] },
    }),
  }),
);
vi.mock(
  "../../../../../packages/ui/src/components/collection/collection-entry/hooks/useFavoriteCollectionEntriesForUserId",
  () => ({
    useFavoriteCollectionEntriesForUserId: () => ({ data: { data: [] } }),
  }),
);
vi.mock(
  "../../../../../packages/ui/src/components/game/hooks/useGames",
  () => ({ useGames: () => ({ data: [] }) }),
);

const OFFERS: SupporterOffers = {
  currency: "USD",
  offers: [
    {
      plan: "supporter",
      interval: "monthly",
      amount: 500,
      displayAmount: "$5.00",
    },
    {
      plan: "supporter",
      interval: "yearly",
      amount: 5000,
      displayAmount: "$50.00",
    },
  ],
};

const FREE_STATUS: SupporterStatus = {
  isSupporter: false,
  status: null,
  plan: null,
  billingInterval: null,
  periodEnd: null,
  cancelAtPeriodEnd: null,
  supporterSince: null,
};

const ACTIVE_STATUS: SupporterStatus = {
  isSupporter: true,
  status: "active",
  plan: "supporter",
  billingInterval: "month",
  periodEnd: "2026-12-15T00:00:00.000Z",
  cancelAtPeriodEnd: false,
  supporterSince: "2026-01-15T00:00:00.000Z",
};

const FREE_PROFILE = {
  username: "cassio",
  banner: null,
  avatar: null,
  isSupporter: false,
  supporterPreferences: null,
};

const SUPPORTER_PROFILE = {
  ...FREE_PROFILE,
  isSupporter: true,
  supporterPreferences: { ...DEFAULT_SUPPORTER_PREFERENCES },
};

const CHECKOUT_URL = "https://checkout.stripe.test/session";

type MutationCallbacks = {
  onSuccess?: (data: { url: string }) => void;
  onError?: (error: unknown) => void;
};

function apiError(status: number) {
  return new ApiError(
    {} as unknown as ConstructorParameters<typeof ApiError>[0],
    {
      status,
      statusText: "",
      url: "/v1/billing/me",
      body: null,
      ok: false,
    },
    "billing error",
  );
}

const MockLink = ({ children, ...props }: React.ComponentProps<"a">) => (
  <a {...props}>{children}</a>
);

const MockModal = ({
  opened,
  title,
  children,
}: {
  opened?: boolean;
  title?: string;
  children?: React.ReactNode;
}) =>
  opened ? (
    <div role="dialog" aria-label={title}>
      {children}
    </div>
  ) : null;

function createClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });
}

function viewElement(
  client: QueryClient,
  props: Partial<React.ComponentProps<typeof SupporterSettingsView>> = {},
) {
  return (
    <QueryClientProvider client={client}>
      <MantineProvider theme={DEFAULT_MANTINE_THEME}>
        <UIProvider
          presenters={{ Link: MockLink, Modal: MockModal }}
          hooks={
            {
              openExternalUrl: mocks.openExternalUrl,
            } as unknown as UIHookRegistry
          }
        >
          <SupporterSettingsView {...props} />
        </UIProvider>
      </MantineProvider>
    </QueryClientProvider>
  );
}

function renderView(
  props: Partial<React.ComponentProps<typeof SupporterSettingsView>> = {},
  client = createClient(),
) {
  return render(viewElement(client, props));
}

const analyticsEvents: Array<{ name: string; properties: unknown }> = [];

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
  analyticsEvents.length = 0;
  setAnalyticsSink((name, properties) => {
    analyticsEvents.push({ name, properties });
  });

  setProjectContext({
    client: "web",
    s3BucketUrl: "",
    serverUrl: "",
    searchUrl: "",
  });

  window.matchMedia = vi.fn().mockReturnValue({
    matches: false,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    addListener: vi.fn(),
    removeListener: vi.fn(),
  });
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );

  mocks.userId = "user-1";
  mocks.status.data = undefined;
  mocks.status.error = null;
  mocks.status.isError = false;
  mocks.status.isLoading = false;
  mocks.status.isFetching = false;
  mocks.status.refetch.mockImplementation(() => {});
  mocks.offers.data = OFFERS;
  mocks.offers.isLoading = false;
  mocks.offers.isError = false;
  mocks.offers.refetch.mockImplementation(() => {});
  mocks.checkout.isPending = false;
  mocks.checkout.mutate.mockImplementation(() => {});
  mocks.profile.data = FREE_PROFILE;
  mocks.profile.isLoading = false;
  mocks.profile.invalidate = vi.fn();

  mocks.actions.actionError = null;
  mocks.actions.cancelError = null;
  mocks.actions.isPortalPending = false;
  mocks.actions.isCancelPending = false;
  mocks.actions.isRestorePending = false;
  mocks.actions.isAnyPending = false;
  mocks.actions.cancelOptions = undefined;

  mocks.openExternalUrl.mockResolvedValue(undefined);
});

afterEach(() => {
  cleanup();
  localStorage.clear();
  setAnalyticsSink(() => {});
  setAnalyticsSink(null);
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("SupporterSettingsView", () => {
  it("shows the free state together with the plans", () => {
    mocks.status.data = FREE_STATUS;

    renderView();

    expect(screen.getByText("supporter.status.free")).toBeTruthy();
    expect(screen.getByTestId("supporter-plan-option-monthly")).toBeTruthy();
    expect(screen.getByTestId("supporter-plan-option-yearly")).toBeTruthy();
    expect(
      screen.getByRole("button", { name: "supporter.plans.monthlyCta" }),
    ).toBeTruthy();
  });

  it("shows renewal details and exposes manage and cancel for an active subscription", async () => {
    mocks.status.data = ACTIVE_STATUS;

    renderView();

    const subscriptionCard = screen.getByTestId("supporter-subscription-card");

    expect(subscriptionCard.textContent).toContain(
      "supporter.subscription.plan",
    );
    expect(subscriptionCard.textContent).toContain("supporter.planName");
    expect(subscriptionCard.textContent).toContain("supporter.billing.monthly");
    expect(subscriptionCard.textContent).toContain(
      "supporter.billing.renewsOn",
    );
    expect(subscriptionCard.textContent).toContain("supporter.status.active");
    expect(screen.queryByTestId("supporter-plan-option-monthly")).toBeNull();

    fireEvent.click(
      screen.getByRole("button", { name: "supporter.actions.manageBilling" }),
    );

    expect(mocks.actions.manageBilling).toHaveBeenCalledTimes(1);

    fireEvent.click(
      screen.getByRole("button", {
        name: "supporter.actions.cancelSubscription",
      }),
    );

    expect(
      screen.getByRole("dialog", { name: "supporter.cancelDialog.title" }),
    ).toBeTruthy();

    fireEvent.click(
      screen.getByRole("button", { name: "supporter.cancelDialog.confirm" }),
    );

    expect(mocks.actions.cancelSubscription).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("treats a trialing subscription as an active one", () => {
    mocks.status.data = { ...ACTIVE_STATUS, status: "trialing" };

    renderView();

    const subscriptionCard = screen.getByTestId("supporter-subscription-card");

    expect(subscriptionCard.textContent).toContain("supporter.status.trialing");
    expect(subscriptionCard.textContent).toContain(
      "supporter.billing.renewsOn",
    );
  });

  it("asks for a payment method on past_due and never offers cancel", () => {
    mocks.status.data = { ...ACTIVE_STATUS, status: "past_due" };

    renderView();

    expect(
      screen.getByText("supporter.subscription.paymentIssue"),
    ).toBeTruthy();
    expect(
      screen.getByRole("button", { name: "supporter.pastDue.action" }),
    ).toBeTruthy();
    expect(
      screen.queryByRole("button", {
        name: "supporter.actions.cancelSubscription",
      }),
    ).toBeNull();

    fireEvent.click(
      screen.getByRole("button", { name: "supporter.pastDue.action" }),
    );

    expect(mocks.actions.manageBilling).toHaveBeenCalledTimes(1);
  });

  it("offers restore instead of cancel while cancellation is pending", () => {
    mocks.status.data = { ...ACTIVE_STATUS, cancelAtPeriodEnd: true };

    renderView();

    expect(
      screen.getByText("supporter.pendingCancellation.title"),
    ).toBeTruthy();
    expect(
      screen.queryByRole("button", {
        name: "supporter.actions.cancelSubscription",
      }),
    ).toBeNull();

    fireEvent.click(
      screen.getByRole("button", {
        name: "supporter.actions.keepSubscription",
      }),
    );

    expect(mocks.actions.restoreSubscription).toHaveBeenCalledTimes(1);
  });

  it("keeps checkout success unconfirmed and polls until it times out", () => {
    vi.useFakeTimers();
    mocks.status.data = FREE_STATUS;

    renderView({ checkout: "success" });

    expect(screen.getByText("supporter.checkout.pending.title")).toBeTruthy();
    expect(
      screen.getByText("supporter.checkout.pending.description"),
    ).toBeTruthy();
    expect(mocks.status.refetch).not.toHaveBeenCalled();
    expect(
      screen.queryByText("supporter.checkout.pending.stillConfirming"),
    ).toBeNull();

    act(() => {
      vi.advanceTimersByTime(4_000);
    });

    expect(mocks.status.refetch).toHaveBeenCalled();

    act(() => {
      vi.advanceTimersByTime(60_000);
    });

    expect(
      screen.getByText("supporter.checkout.pending.stillConfirming"),
    ).toBeTruthy();
    expect(
      screen.getByRole("button", {
        name: "supporter.checkout.pending.refresh",
      }),
    ).toBeTruthy();
  });

  it("confirms the subscription once the server reports the supporter", () => {
    mocks.status.data = ACTIVE_STATUS;

    renderView({ checkout: "success" });

    expect(screen.getByText("supporter.checkout.success.title")).toBeTruthy();
    expect(screen.queryByText("supporter.checkout.pending.title")).toBeNull();
    expect(
      screen.getByTestId("supporter-settings-banner-success"),
    ).toBeTruthy();
  });

  it("shows a neutral alert when checkout was cancelled", () => {
    mocks.status.data = FREE_STATUS;

    renderView({ checkout: "cancel" });

    expect(screen.getByText("supporter.checkout.cancel.title")).toBeTruthy();
    expect(
      screen.getByText("supporter.checkout.cancel.description"),
    ).toBeTruthy();
    expect(screen.queryByText("supporter.checkout.success.title")).toBeNull();
  });

  it("blocks checkout and shows billing unavailable when status returns 503", () => {
    mocks.status.error = apiError(503);
    mocks.status.isError = true;

    renderView();

    expect(
      screen.getByText("supporter.errors.billingUnavailable"),
    ).toBeTruthy();
    expect(screen.queryByTestId("supporter-plan-option-monthly")).toBeNull();
    expect(
      screen.queryByRole("button", { name: "supporter.plans.monthlyCta" }),
    ).toBeNull();
    expect(screen.getByTestId("supporter-perks-settings")).toBeTruthy();
    expect(screen.getByTestId("supporter-always-free-card")).toBeTruthy();

    fireEvent.click(
      screen.getByRole("button", { name: "supporter.actions.retry" }),
    );

    expect(mocks.status.refetch).toHaveBeenCalled();
  });

  it("surfaces an existing subscription when checkout conflicts", () => {
    mocks.status.data = FREE_STATUS;
    mocks.checkout.mutate.mockImplementation(
      (_variables: unknown, callbacks?: MutationCallbacks) => {
        callbacks?.onError?.(apiError(409));
      },
    );

    renderView();

    fireEvent.click(
      screen.getByRole("button", { name: "supporter.plans.monthlyCta" }),
    );

    expect(
      screen.getByText("supporter.errors.existingSubscription"),
    ).toBeTruthy();
    expect(mocks.status.invalidate).toHaveBeenCalled();
  });

  it("maps a network checkout failure to an inline banner", () => {
    mocks.status.data = FREE_STATUS;
    mocks.checkout.mutate.mockImplementation(
      (_variables: unknown, callbacks?: MutationCallbacks) => {
        callbacks?.onError?.(new TypeError("fetch failed"));
      },
    );

    renderView();

    fireEvent.click(
      screen.getByRole("button", { name: "supporter.plans.monthlyCta" }),
    );

    expect(screen.getByRole("alert")).toBeTruthy();
    expect(screen.getByText("supporter.errors.network")).toBeTruthy();
  });

  it("sends an unauthorized checkout failure to sign-in instead of a banner", () => {
    mocks.status.data = FREE_STATUS;
    mocks.checkout.mutate.mockImplementation(
      (_variables: unknown, callbacks?: MutationCallbacks) => {
        callbacks?.onError?.(apiError(401));
      },
    );

    renderView();

    fireEvent.click(
      screen.getByRole("button", { name: "supporter.plans.monthlyCta" }),
    );

    expect(mocks.redirectToAuth).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("redirects signed-out users to auth instead of starting checkout", () => {
    mocks.userId = undefined;
    mocks.status.data = undefined;

    renderView();

    expect(screen.getByTestId("supporter-plan-option-monthly")).toBeTruthy();

    fireEvent.click(
      screen.getByRole("button", { name: "supporter.plans.monthlyCta" }),
    );

    expect(mocks.redirectToAuth).toHaveBeenCalledTimes(1);
    expect(mocks.checkout.mutate).not.toHaveBeenCalled();
  });

  it("seeds the interval from the route and starts checkout with it", async () => {
    mocks.status.data = FREE_STATUS;
    mocks.checkout.mutate.mockImplementation(
      (_variables: unknown, callbacks?: MutationCallbacks) => {
        callbacks?.onSuccess?.({ url: CHECKOUT_URL });
      },
    );
    const onCheckoutStarted = vi.fn();

    renderView({ interval: "yearly", onCheckoutStarted });

    expect(
      screen
        .getByTestId("supporter-plan-option-yearly")
        .getAttribute("aria-pressed"),
    ).toBe("true");
    expect(
      screen.getByTestId("supporter-plan-option-yearly").textContent,
    ).toContain("$50.00");

    fireEvent.click(
      screen.getByRole("button", { name: "supporter.plans.yearlyCta" }),
    );

    expect(mocks.checkout.mutate).toHaveBeenCalledWith(
      { interval: "yearly", locale: "en" },
      expect.anything(),
    );
    expect(onCheckoutStarted).toHaveBeenCalledTimes(1);
    await waitFor(() =>
      expect(mocks.openExternalUrl).toHaveBeenCalledWith(CHECKOUT_URL),
    );
  });

  it("updates the selected plan when another option is picked", () => {
    mocks.status.data = FREE_STATUS;

    renderView();

    const yearly = screen.getByTestId("supporter-plan-option-yearly");

    expect(yearly.getAttribute("aria-pressed")).toBe("false");

    fireEvent.click(yearly);

    expect(yearly.getAttribute("aria-pressed")).toBe("true");
    expect(
      screen.getByRole("button", { name: "supporter.plans.yearlyCta" }),
    ).toBeTruthy();

    fireEvent.click(
      screen.getByRole("button", { name: "supporter.plans.yearlyCta" }),
    );

    expect(mocks.checkout.mutate).toHaveBeenCalledWith(
      { interval: "yearly", locale: "en" },
      expect.anything(),
    );
  });

  it("shows pricing unavailable and retries when offers fail", () => {
    mocks.status.data = FREE_STATUS;
    mocks.offers.data = undefined;
    mocks.offers.isError = true;

    renderView();

    expect(screen.getByText("supporter.plans.priceUnavailable")).toBeTruthy();
    expect(screen.queryByText("$5.00")).toBeNull();
    expect(screen.queryByText("USD")).toBeNull();

    fireEvent.click(
      screen.getByRole("button", { name: "supporter.plans.retry" }),
    );

    expect(mocks.offers.refetch).toHaveBeenCalledTimes(1);
  });

  it("locks the perks with the example preview and always-free card for free users", () => {
    mocks.status.data = FREE_STATUS;

    renderView();

    expect(screen.getByTestId("supporter-perks-settings")).toBeTruthy();
    expect(screen.getByTestId("supporter-always-free-card")).toBeTruthy();
    expect(
      screen.getByText("supporter.perks.preview.exampleCaption"),
    ).toBeTruthy();
    expect(screen.getByText("supporter.perks.locked.note")).toBeTruthy();
    expect(screen.queryByText("supporter.perks.saved")).toBeNull();
    expect(screen.getByText(/settings\.premium\.billingHelp/)).toBeTruthy();
  });

  it("shows editable perks for a supporter whose profile returns preferences", () => {
    mocks.status.data = ACTIVE_STATUS;
    mocks.profile.data = SUPPORTER_PROFILE;

    renderView();

    expect(screen.getByText("supporter.perks.preview.caption")).toBeTruthy();
    expect(screen.getByText("supporter.perks.heading")).toBeTruthy();
    expect(screen.queryByText("supporter.perks.locked.note")).toBeNull();

    const themeSwitch = screen.getByRole("switch", {
      name: "supporter.perks.theme.title",
    }) as HTMLInputElement;

    expect(themeSwitch.disabled).toBe(false);
  });

  it("disables the perks and retries the profile when prefs are missing", () => {
    mocks.status.data = ACTIVE_STATUS;

    renderView();

    expect(screen.getByText("supporter.perks.errors.missing")).toBeTruthy();
    expect(
      (
        screen.getByRole("switch", {
          name: "supporter.perks.theme.title",
        }) as HTMLInputElement
      ).disabled,
    ).toBe(true);

    mocks.profile.invalidate.mockClear();

    fireEvent.click(
      screen.getByRole("button", { name: "supporter.perks.errors.retry" }),
    );

    expect(mocks.profile.invalidate).toHaveBeenCalledTimes(1);
  });

  it("flips locked perks to edit after activation and the profile refetch", () => {
    mocks.status.data = FREE_STATUS;
    const client = createClient();
    const view = renderView({}, client);

    expect(screen.getByText("supporter.perks.locked.note")).toBeTruthy();
    expect(mocks.profile.invalidate).not.toHaveBeenCalled();

    // Billing sees the new subscription before the public profile does.
    mocks.status.data = ACTIVE_STATUS;
    view.rerender(viewElement(client));

    expect(screen.getByText("supporter.perks.errors.missing")).toBeTruthy();
    expect(mocks.profile.invalidate).toHaveBeenCalledTimes(1);

    // The refetched profile arrives with the preferences, without a reload.
    mocks.profile.data = SUPPORTER_PROFILE;
    view.rerender(viewElement(client));

    expect(screen.getByText("supporter.perks.preview.caption")).toBeTruthy();
    expect(screen.queryByText("supporter.perks.locked.note")).toBeNull();
    expect(
      (
        screen.getByRole("switch", {
          name: "supporter.perks.theme.title",
        }) as HTMLInputElement
      ).disabled,
    ).toBe(false);
    expect(mocks.profile.invalidate).toHaveBeenCalledTimes(1);
  });
});

describe("SupporterSettingsView analytics", () => {
  const eventsNamed = (name: string) =>
    analyticsEvents.filter((event) => event.name === name);

  it("tracks checkout_started after the session is created and before opening the URL", async () => {
    mocks.status.data = FREE_STATUS;
    let checkoutEventsBeforeOpen = -1;
    mocks.checkout.mutate.mockImplementation(
      (_variables: unknown, callbacks?: MutationCallbacks) => {
        callbacks?.onSuccess?.({ url: CHECKOUT_URL });
      },
    );
    mocks.openExternalUrl.mockImplementation(async () => {
      checkoutEventsBeforeOpen = eventsNamed("checkout_started").length;
    });

    renderView({ interval: "yearly" });

    fireEvent.click(
      screen.getByRole("button", { name: "supporter.plans.yearlyCta" }),
    );

    await waitFor(() =>
      expect(mocks.openExternalUrl).toHaveBeenCalledWith(CHECKOUT_URL),
    );
    expect(checkoutEventsBeforeOpen).toBe(1);
    expect(eventsNamed("checkout_started")).toEqual([
      { name: "checkout_started", properties: { interval: "yearly" } },
    ]);
    const stored = JSON.parse(
      localStorage.getItem(PENDING_CHECKOUT_STORAGE_KEY) ?? "null",
    );
    expect(stored).toMatchObject({
      userId: "user-1",
      interval: "yearly",
      startedAt: expect.any(Number),
    });
  });

  it("does not track checkout_started when checkout fails", () => {
    mocks.status.data = FREE_STATUS;
    mocks.checkout.mutate.mockImplementation(
      (_variables: unknown, callbacks?: MutationCallbacks) => {
        callbacks?.onError?.(apiError(409));
      },
    );

    renderView();

    fireEvent.click(
      screen.getByRole("button", { name: "supporter.plans.monthlyCta" }),
    );

    expect(eventsNamed("checkout_started")).toHaveLength(0);
    expect(localStorage.getItem(PENDING_CHECKOUT_STORAGE_KEY)).toBeNull();
  });

  it("emits subscription_started once with the purchased interval after returning without checkout=success", async () => {
    mocks.status.data = FREE_STATUS;
    mocks.checkout.mutate.mockImplementation(
      (_variables: unknown, callbacks?: MutationCallbacks) => {
        callbacks?.onSuccess?.({ url: CHECKOUT_URL });
      },
    );
    const view = renderView({ interval: "yearly" });

    fireEvent.click(
      screen.getByRole("button", { name: "supporter.plans.yearlyCta" }),
    );
    await waitFor(() =>
      expect(mocks.openExternalUrl).toHaveBeenCalledWith(CHECKOUT_URL),
    );
    expect(eventsNamed("subscription_started")).toHaveLength(0);

    // Full page load (web) or app resume (native) without `?checkout=success`.
    view.unmount();
    mocks.status.data = ACTIVE_STATUS;
    renderView();

    await waitFor(() =>
      expect(eventsNamed("subscription_started")).toHaveLength(1),
    );
    expect(eventsNamed("subscription_started")[0].properties).toEqual({
      interval: "yearly",
    });
    expect(localStorage.getItem(PENDING_CHECKOUT_STORAGE_KEY)).toBeNull();
  });

  it("emits nothing for an existing supporter without a pending checkout", () => {
    mocks.status.data = ACTIVE_STATUS;

    renderView();

    expect(eventsNamed("subscription_started")).toHaveLength(0);
  });

  it("emits subscription_started once under StrictMode and remounts", () => {
    localStorage.setItem(
      PENDING_CHECKOUT_STORAGE_KEY,
      JSON.stringify({
        userId: "user-1",
        interval: "monthly",
        startedAt: Date.now(),
      }),
    );
    mocks.status.data = ACTIVE_STATUS;
    const first = render(
      <React.StrictMode>{viewElement(createClient())}</React.StrictMode>,
    );

    expect(eventsNamed("subscription_started")).toEqual([
      { name: "subscription_started", properties: { interval: "monthly" } },
    ]);

    first.unmount();
    render(viewElement(createClient()));

    expect(eventsNamed("subscription_started")).toHaveLength(1);
  });

  it("ignores and removes a pending checkout from another user", () => {
    localStorage.setItem(
      PENDING_CHECKOUT_STORAGE_KEY,
      JSON.stringify({
        userId: "user-2",
        interval: "yearly",
        startedAt: Date.now(),
      }),
    );
    mocks.status.data = ACTIVE_STATUS;

    renderView();

    expect(eventsNamed("subscription_started")).toHaveLength(0);
    expect(localStorage.getItem(PENDING_CHECKOUT_STORAGE_KEY)).toBeNull();
  });

  it("ignores and removes an expired pending checkout", () => {
    localStorage.setItem(
      PENDING_CHECKOUT_STORAGE_KEY,
      JSON.stringify({
        userId: "user-1",
        interval: "monthly",
        startedAt: Date.now() - 25 * 60 * 60 * 1000,
      }),
    );
    mocks.status.data = ACTIVE_STATUS;

    renderView();

    expect(eventsNamed("subscription_started")).toHaveLength(0);
    expect(localStorage.getItem(PENDING_CHECKOUT_STORAGE_KEY)).toBeNull();
  });

  it.each([
    ["invalid JSON", "{not-json"],
    [
      "unknown interval",
      JSON.stringify({
        userId: "user-1",
        interval: "weekly",
        startedAt: Date.now(),
      }),
    ],
    [
      "missing timestamp",
      JSON.stringify({ userId: "user-1", interval: "monthly" }),
    ],
  ])("ignores and removes a malformed pending checkout (%s)", (_label, raw) => {
    localStorage.setItem(PENDING_CHECKOUT_STORAGE_KEY, raw);
    mocks.status.data = ACTIVE_STATUS;

    renderView();

    expect(eventsNamed("subscription_started")).toHaveLength(0);
    expect(localStorage.getItem(PENDING_CHECKOUT_STORAGE_KEY)).toBeNull();
  });
});
