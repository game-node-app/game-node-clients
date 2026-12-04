// @vitest-environment jsdom
import { describe, expect, it, vi } from "vitest";
import {
  beforeOAuthCapture,
  isPrivateAuthUrl,
  protectOAuthPage,
} from "../../../../../packages/analytics/src/oauthPrivacy";
const mocks = vi.hoisted(() => ({ config: vi.fn(), stop: vi.fn() }));
vi.mock("posthog-js", () => ({
  default: { set_config: mocks.config, stopSessionRecording: mocks.stop },
}));
describe("OAuth telemetry boundary", () => {
  it.each([
    "/auth?sig=secret",
    "/v1/connections/gog/auth/init",
    "/v1/connections/gog/auth/callback",
    "/v1/connections/amazongames/auth/init",
    "/v1/connections/amazongames/auth/callback",
    "/pt-BR/oauth/consent?state=secret",
    "/home?oauth_query=secret",
    "/auth?error=failed",
  ])("drops initial/SPA captures for %s", (url) => {
    expect(isPrivateAuthUrl(url)).toBe(true);
    expect(
      beforeOAuthCapture({
        event: "$pageview",
        properties: { $current_url: `https://gamenode.app${url}` },
      } as never),
    ).toBeNull();
    protectOAuthPage(url);
    expect(mocks.config).toHaveBeenLastCalledWith({
      autocapture: false,
      disable_session_recording: true,
    });
    expect(mocks.stop).toHaveBeenCalled();
  });
  it("scrubs sensitive referrers and nested URLs on later ordinary pages", () => {
    const event = {
      event: "$pageview",
      properties: {
        $current_url: "https://gamenode.app/game/12",
        $referrer: "https://gamenode.app/auth?sig=secret&resource=a&resource=b",
        nested: { href: "/oauth/consent?sig=secret" },
        access_token: "secret",
      },
    };
    const result = beforeOAuthCapture(event as never);
    expect(JSON.stringify(result)).not.toContain("secret");
    expect(result?.properties.$current_url).toBe(event.properties.$current_url);
    expect(
      beforeOAuthCapture({
        event: "$pageview",
        properties: { $current_url: "/game/12", $referrer: "/home" },
      } as never)?.properties.$referrer,
    ).toBe("/home");
    protectOAuthPage("/game/12");
    expect(mocks.config).toHaveBeenLastCalledWith({
      autocapture: true,
      disable_session_recording: false,
    });
  });
});

it("scrubs GOG URLs and nested callback codes from captures", () => {
  const url =
    "https://embed.gog.com/on_login_success?origin=client&code=fake-gog-secret";
  expect(isPrivateAuthUrl(url)).toBe(true);
  const result = beforeOAuthCapture({
    event: "error",
    properties: {
      $current_url: "/preferences/connections",
      href: url,
      request: { callbackParams: { code: url }, state: "fake-state" },
    },
  } as never);
  expect(JSON.stringify(result)).not.toContain("fake-gog-secret");
  expect(JSON.stringify(result)).not.toContain("fake-state");
});

it("scrubs Amazon Games callback URLs and authorization codes from captures", () => {
  const url =
    "https://www.amazon.com/?openid.oa2.authorization_code=fake-amazon-secret";
  expect(isPrivateAuthUrl(url)).toBe(true);
  const result = beforeOAuthCapture({
    event: "error",
    properties: {
      $current_url: "/preferences/connections",
      href: url,
      request: {
        callbackParams: { code: url },
        state: "fake-amazon-state",
        "openid.oa2.authorization_code": "fake-amazon-direct",
      },
    },
  } as never);
  expect(JSON.stringify(result)).not.toContain("fake-amazon-secret");
  expect(JSON.stringify(result)).not.toContain("fake-amazon-state");
  expect(JSON.stringify(result)).not.toContain("fake-amazon-direct");
});
