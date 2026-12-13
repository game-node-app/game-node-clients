import { describe, expect, it } from "vitest";
import {
  getUsernameCooldownEnd,
  USERNAME_COOLDOWN_MS,
} from "../../../../../packages/ui/src/components/profile/util/usernameCooldown";

const DAY = 24 * 60 * 60 * 1000;
const CREATED_AT = Date.parse("2026-01-01T12:00:00.000Z");
const NOW = Date.parse("2026-03-15T12:00:00.000Z");

function profile(lastUpdatedDaysAfterCreation: number | null): {
  createdAt: string;
  usernameLastUpdatedAt: string | null;
} {
  return {
    createdAt: new Date(CREATED_AT).toISOString(),
    usernameLastUpdatedAt:
      lastUpdatedDaysAfterCreation == null
        ? null
        : new Date(
            CREATED_AT + lastUpdatedDaysAfterCreation * DAY,
          ).toISOString(),
  };
}

describe("getUsernameCooldownEnd", () => {
  it("lets a profile that never changed its username change it now", () => {
    expect(getUsernameCooldownEnd(profile(null), NOW)).toBeNull();
  });

  it.each([1, 6])(
    "has no cooldown left 30 days after a change made %i day(s) into the profile",
    (days) => {
      expect(getUsernameCooldownEnd(profile(days), NOW)).toBeNull();
    },
  );

  it("honours a stamp written during the first week once that week is over", () => {
    expect(
      getUsernameCooldownEnd(profile(6), CREATED_AT + 10 * DAY)?.getTime(),
    ).toBe(CREATED_AT + 6 * DAY + USERNAME_COOLDOWN_MS);
  });

  it("locks the username for 30 days after a change made outside the first week", () => {
    const changedAt = CREATED_AT + 10 * DAY;
    const end = getUsernameCooldownEnd(
      {
        createdAt: new Date(CREATED_AT).toISOString(),
        usernameLastUpdatedAt: new Date(changedAt).toISOString(),
      },
      changedAt + DAY,
    );

    expect(end?.getTime()).toBe(changedAt + USERNAME_COOLDOWN_MS);
  });

  it("reports no cooldown while the profile is still inside its first week", () => {
    const withinGrace = CREATED_AT + 2 * DAY;
    expect(
      getUsernameCooldownEnd(
        {
          createdAt: new Date(CREATED_AT).toISOString(),
          usernameLastUpdatedAt: new Date(CREATED_AT - 100 * DAY).toISOString(),
        },
        withinGrace,
      ),
    ).toBeNull();
  });

  it("reports no cooldown once 30 days have passed since the last change", () => {
    const changedAt = CREATED_AT + 10 * DAY;
    expect(
      getUsernameCooldownEnd(
        {
          createdAt: new Date(CREATED_AT).toISOString(),
          usernameLastUpdatedAt: new Date(changedAt).toISOString(),
        },
        changedAt + USERNAME_COOLDOWN_MS,
      ),
    ).toBeNull();
  });

  it("ignores missing or unparseable data", () => {
    expect(getUsernameCooldownEnd(undefined, NOW)).toBeNull();
    expect(
      getUsernameCooldownEnd(
        { createdAt: "not-a-date", usernameLastUpdatedAt: null },
        NOW,
      ),
    ).toBeNull();
  });
});
