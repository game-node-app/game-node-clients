const { readFileSync } = require("node:fs");

/**
 * Validates the Coolify endpoint and returns the `api` helper plus the origin.
 * Shared by the release deploy and the staging preview flow.
 */
function createCoolifyClient({
  url,
  token,
  accessClientId,
  accessClientSecret,
  request = fetch,
}) {
  if (!url || !token || !accessClientId || !accessClientSecret)
    throw new Error("Missing or invalid Coolify deployment configuration.");
  const base = new URL(url);
  if (
    base.protocol !== "https:" ||
    base.username ||
    base.password ||
    base.search ||
    base.hash ||
    base.pathname !== "/"
  )
    throw new Error("Invalid Coolify URL.");
  async function api(path, method = "GET", body, { ignoreStatuses = [] } = {}) {
    const response = await request(`${base.origin}/api/v1${path}`, {
      method,
      redirect: "error",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
        "CF-Access-Client-Id": accessClientId,
        "CF-Access-Client-Secret": accessClientSecret,
      },
      body: body && JSON.stringify(body),
      signal: AbortSignal.timeout(30000),
    });
    if (!response.ok) {
      if (ignoreStatuses.includes(response.status)) return {};
      throw new Error(
        `Coolify ${method} ${path} failed: HTTP ${response.status}`,
      );
    }
    return response.json();
  }
  return { origin: base.origin, api };
}

/**
 * Polls a deployment until it finishes. `healthUrl` is optional: PR previews
 * only need the deployment to finish, releases also verify the live site.
 */
async function waitForDeployment(
  { api, deployment, healthUrl, request = fetch },
  wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
) {
  for (let attempt = 0; attempt < 120; attempt++) {
    const { status } = await api(
      `/deployments/${encodeURIComponent(deployment)}`,
    );
    if (typeof status !== "string")
      throw new Error("Coolify returned an invalid deployment status.");
    if (status === "finished") {
      if (!healthUrl) return deployment;
      const response = await request(healthUrl, {
        redirect: "error",
        signal: AbortSignal.timeout(30000),
      });
      if (!response.ok)
        throw new Error(
          `Application HTTP health check failed: HTTP ${response.status}`,
        );
      return deployment;
    }
    if (status === "failed" || status.startsWith("cancelled"))
      throw new Error("Coolify deployment failed or was cancelled.");
    await wait(10000);
  }
  throw new Error("Timed out waiting for Coolify deployment.");
}

async function deployApplication(
  {
    url,
    token,
    accessClientId,
    accessClientSecret,
    uuid,
    image,
    tag,
    healthUrl,
  },
  request = fetch,
  wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
) {
  if (!/^[a-zA-Z0-9]+$/.test(uuid || "") || !/^[a-f0-9]{40}$/.test(tag || ""))
    throw new Error("Missing or invalid Coolify deployment configuration.");
  const { api } = createCoolifyClient({
    url,
    token,
    accessClientId,
    accessClientSecret,
    request,
  });
  const healthUrls = new Map([
    ["lamarcke/game-node-web", "https://gamenode.app"],
    ["lamarcke/game-node-admin", "https://admin.gamenode.app"],
  ]);
  const resolvedHealthUrl = healthUrl ?? healthUrls.get(image);
  if (!resolvedHealthUrl) throw new Error("Unknown release image.");
  const applicationPath = `/applications/${encodeURIComponent(uuid)}`;
  const application = await api(applicationPath);
  if (
    application.build_pack !== "dockerimage" ||
    application.docker_registry_image_name !== image
  ) {
    throw new Error(
      "Coolify target must be a Docker image application using the expected image.",
    );
  }
  await api(applicationPath, "PATCH", {
    docker_registry_image_tag: tag,
  });
  const result = await api(`/deploy?uuid=${encodeURIComponent(uuid)}`, "POST");
  const deployment = result.deployments?.[0]?.deployment_uuid;
  if (typeof deployment !== "string" || !/^[a-zA-Z0-9]+$/.test(deployment))
    throw new Error("Coolify did not return a deployment UUID.");
  return waitForDeployment(
    { api, deployment, healthUrl: resolvedHealthUrl, request },
    wait,
  );
}

if (require.main === module) {
  const app = process.env.RELEASE_APP;
  if (!["web", "admin"].includes(app))
    throw new Error("Select web or admin explicitly.");
  const release = JSON.parse(readFileSync(".release.json", "utf8"));
  if (!release.apps.includes(app))
    throw new Error("App is not selected in this release snapshot.");
  deployApplication({
    url: process.env.COOLIFY_URL,
    token: process.env.COOLIFY_TOKEN,
    accessClientId: process.env.CF_ACCESS_CLIENT_ID,
    accessClientSecret: process.env.CF_ACCESS_CLIENT_SECRET,
    uuid: process.env[`COOLIFY_${app.toUpperCase()}_APP_UUID`],
    image: `lamarcke/game-node-${app}`,
    tag: release.source,
  }).catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}

module.exports = {
  createCoolifyClient,
  waitForDeployment,
  deployApplication,
};
