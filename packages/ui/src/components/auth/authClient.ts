import { createAuthClient } from "better-auth/react";
import { oauthProviderClient } from "@better-auth/oauth-provider/client";
import { adminClient } from "better-auth/client/plugins";

// Explicit types: inferred ones reference better-auth's nested zod, which apps with `declaration` can't name (TS2742).
export interface AuthClientOptions {
  baseURL: string;
  basePath: string;
  plugins: (
    | ReturnType<typeof adminClient>
    | ReturnType<typeof oauthProviderClient>
  )[];
  fetchOptions: { credentials: "include" };
}
export type AuthClient = ReturnType<typeof createAuthClient<AuthClientOptions>>;

/** Base options shared by every app; mobile wraps them with `withCapacitor` on native. */
export const getAuthClientOptions = (baseURL: string): AuthClientOptions => ({
  baseURL,
  basePath: "/v1/auth",
  plugins: [adminClient(), oauthProviderClient()],
  fetchOptions: { credentials: "include" },
});

/**
 * A settled anonymous session, used until an app entry calls `setupAuthClient`.
 * Shared views must stay renderable without one (unit tests mount them with
 * their own providers), so the unconfigured client reports "no session, done
 * loading" instead of throwing on `authClient.useSession`.
 */
const unconfiguredAuthClient = {
  useSession: () => ({ data: null, isPending: false }),
} as unknown as AuthClient;

/** Set once by `setupAuthClient`, the same way apps call `setupWrapper`. */
export let authClient: AuthClient = unconfiguredAuthClient;

export function setupAuthClient(options: AuthClientOptions) {
  authClient = createAuthClient(options);
}
