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

/** The pre-optimization check, kept as the reference for the fast path. */
function referenceIsPrivateAuthUrl(value: string) {
  try {
    const url = new URL(value, "https://local.invalid");
    return (
      /\/(?:auth|oauth\/consent)\/?$/.test(url.pathname) ||
      /\/connections\/[^/]+\/auth\/(?:init|callback)\/?$/.test(url.pathname) ||
      [
        "sig",
        "oauth_query",
        "access_token",
        "refresh_token",
        "id_token",
        "code",
        "cookie",
        "openid.oa2.authorization_code",
        "openid.oa2.code_challenge",
      ].some(
        (key) =>
          url.searchParams.has(key) ||
          new URLSearchParams(url.hash.slice(1)).has(key),
      )
    );
  } catch {
    return false;
  }
}

it.each([
  "/game/12",
  "https://images.igdb.com/igdb/image/upload/t_cover_big/co1.jpg",
  "width: 50%",
  "/home?tab=library&code=1",
  "/home?code",
  "/home?x=1#code=2",
  "/home#access_token=abc&x=1",
  "/home?c%6Fde=1",
  "/home?co\nde=1",
  "/home?codec=1",
  "/home?barcode=1",
  "/home?x=code",
  "/v1/connections/gog/auth/init?x=1",
  "/Auth",
  "/author/12",
  "/home?openid.oa2.code_challenge=1",
  "/home?openid.oa2.code_challenge_method=1",
  "/home?sig=",
  "/home?%73ig=1#",
  "plain text with ? and # but no params",
  "",
])("fast path agrees with the full URL check for %j", (value) => {
  expect(isPrivateAuthUrl(value)).toBe(referenceIsPrivateAuthUrl(value));
});

it("returns snapshot payloads untouched when nothing is private", () => {
  const properties = {
    $current_url: "/game/12",
    $snapshot_data: [{ data: { node: { attributes: { src: "/a.png" } } } }],
  };
  const result = beforeOAuthCapture({
    event: "$snapshot",
    properties,
  } as never);
  expect(result?.properties).toBe(properties);
});
