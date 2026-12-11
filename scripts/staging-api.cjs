const { createCoolifyClient, waitForDeployment } = require("./deploy-coolify.cjs");

const IMAGE = "lamarcke/game-node-server";
const API_HEALTH_URL = "https://staging-api.gamenode.app/v1/health";

function assertAppUuid(uuid) {
    if (!/^[a-zA-Z0-9]+$/.test(uuid || "")) throw new Error("Missing or invalid Coolify deployment configuration.");
}

function assertDockerTag(tag) {
    if (!/^[a-f0-9]{40}$/.test(tag || "")) throw new Error("Invalid API image tag: expected a 40 character commit.");
}

/**
 * The server publishes one immutable image per commit on its main branch, so the
 * most recently pushed tag is the build staging has to run next.
 */
async function latestPublishedTag({ request = fetch } = {}) {
    const response = await request(
        `https://hub.docker.com/v2/repositories/${IMAGE}/tags?page_size=100&ordering=last_updated`,
        {
            redirect: "error",
            headers: { Accept: "application/json" },
            signal: AbortSignal.timeout(30000),
        },
    );
    if (!response.ok) throw new Error(`Docker Hub tag lookup failed: HTTP ${response.status}`);
    const body = await response.json();
    if (!Array.isArray(body?.results)) throw new Error("Docker Hub returned an invalid tag list.");
    const tag = body.results.map((entry) => entry?.name).find((name) => /^[a-f0-9]{40}$/.test(name || ""));
    if (!tag) throw new Error("Docker Hub has no published API image yet.");
    return tag;
}

/**
 * Moves the staging API to a published server image. It is a no-op when staging
 * already runs that commit, and a failed deployment restores the previous tag so
 * the next run retries instead of leaving Coolify pinned to a broken build.
 */
async function syncStagingApi(
    { url, token, uuid, tag, latestTag = latestPublishedTag },
    request = fetch,
    wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
) {
    assertAppUuid(uuid);
    if (tag !== undefined) assertDockerTag(tag);
    const { api } = createCoolifyClient({ url, token, request });
    const applicationPath = `/applications/${encodeURIComponent(uuid)}`;
    const application = await api(applicationPath);
    if (application.build_pack !== "dockerimage" || application.docker_registry_image_name !== IMAGE)
        throw new Error("Coolify target must be the staging API Docker image application.");
    const targetTag = tag ?? (await latestTag({ request }));
    assertDockerTag(targetTag);
    const previousTag = application.docker_registry_image_tag;
    if (previousTag === targetTag) return { updated: false, tag: targetTag };
    await api(applicationPath, "PATCH", { docker_registry_image_tag: targetTag });
    const result = await api(`/deploy?uuid=${encodeURIComponent(uuid)}`, "POST");
    const deployment = result.deployments?.[0]?.deployment_uuid;
    if (typeof deployment !== "string" || !/^[a-zA-Z0-9]+$/.test(deployment))
        throw new Error("Coolify did not return a deployment UUID.");
    try {
        await waitForDeployment({ api, deployment, healthUrl: API_HEALTH_URL, request, attempts: 240 }, wait);
    } catch (error) {
        // Best effort: keep the tag on the build that was already healthy.
        if (/^[a-f0-9]{40}$/.test(previousTag || ""))
            await api(applicationPath, "PATCH", { docker_registry_image_tag: previousTag }).catch(() => {});
        throw error;
    }
    return { updated: true, tag: targetTag, deployment };
}

if (require.main === module) {
    const command = process.argv[2];
    const run = async () => {
        if (command !== "sync") throw new Error("Use sync.");
        const result = await syncStagingApi({
            url: process.env.COOLIFY_URL,
            token: process.env.COOLIFY_TOKEN,
            uuid: process.env.COOLIFY_STAGING_API_APP_UUID,
            tag: process.env.API_IMAGE_TAG || undefined,
        });
        if (result.updated) console.log(`Staging API deployed ${result.tag}.`);
        else console.log(`Staging API already runs ${result.tag}.`);
    };
    run().catch((error) => {
        console.error(error.message);
        process.exitCode = 1;
    });
}

module.exports = { syncStagingApi, latestPublishedTag };
