const { createCoolifyClient, waitForDeployment } = require("./deploy-coolify.cjs");

const IMAGE = "lamarcke/game-node-web";
const STAGING_HEALTH_URL = "https://staging.gamenode.app";

function assertPreviewId(pullRequestId) {
    if (!/^[1-9]\d{0,8}$/.test(String(pullRequestId))) throw new Error("Invalid pull request id.");
}

function assertDockerTag(dockerTag, prefix) {
    if (!new RegExp(`^${prefix}[a-f0-9]{40}$`).test(dockerTag || ""))
        throw new Error(`Invalid image tag: expected ${prefix}<commit>.`);
}

function assertPullRequestUrl(pullRequestHtmlUrl, pullRequestId) {
    if (!new RegExp(`^https://github\\.com/[\\w.-]+/[\\w.-]+/pull/${pullRequestId}$`).test(pullRequestHtmlUrl || ""))
        throw new Error("Invalid pull request URL.");
}

async function requireImageApplication(api, applicationPath) {
    const application = await api(applicationPath);
    if (application.build_pack !== "dockerimage" || application.docker_registry_image_name !== IMAGE)
        throw new Error("Coolify target must be the staging Docker image application for the web app.");
}

/**
 * Creates (or updates) the PR preview for `pullRequestId` on the staging web
 * application and waits for its deployment. Every preview shares the fixed
 * staging API and database; only the web image tag differs per pull request.
 */
async function openPreview(
    { url, token, uuid, pullRequestId, pullRequestHtmlUrl, dockerTag },
    request = fetch,
    wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
) {
    if (!/^[a-zA-Z0-9]+$/.test(uuid || "")) throw new Error("Missing or invalid Coolify deployment configuration.");
    assertPreviewId(pullRequestId);
    assertDockerTag(dockerTag, `pr-${pullRequestId}-`);
    assertPullRequestUrl(pullRequestHtmlUrl, pullRequestId);
    const { api } = createCoolifyClient({ url, token, request });
    const applicationPath = `/applications/${encodeURIComponent(uuid)}`;
    await requireImageApplication(api, applicationPath);
    const result = await api(`${applicationPath}/previews`, "POST", {
        pull_request_id: String(pullRequestId),
        pull_request_html_url: pullRequestHtmlUrl,
        docker_tag: dockerTag,
        force: true,
        instant_deploy: true,
    });
    const deployment = result.deployment_uuid;
    if (typeof deployment !== "string" || !/^[a-zA-Z0-9]+$/.test(deployment))
        throw new Error("Coolify did not return a preview deployment UUID.");
    await waitForDeployment({ api, deployment, request }, wait);
    return { deployment, domain: result.preview?.domains ?? null };
}

/** Deletes the preview and its container when the pull request closes. */
async function closePreview({ url, token, uuid, pullRequestId }, request = fetch) {
    if (!/^[a-zA-Z0-9]+$/.test(uuid || "")) throw new Error("Missing or invalid Coolify deployment configuration.");
    assertPreviewId(pullRequestId);
    const { api } = createCoolifyClient({ url, token, request });
    const applicationPath = `/applications/${encodeURIComponent(uuid)}`;
    await requireImageApplication(api, applicationPath);
    await api(
        `${applicationPath}/previews/${encodeURIComponent(pullRequestId)}`,
        "DELETE",
        undefined,
        // A pull request that never built a preview has nothing to delete.
        { ignoreStatuses: [404] },
    );
}

/** Deploys the long-lived staging site (staging.gamenode.app) with a main build. */
async function deployStagingWeb(
    { url, token, uuid, tag },
    request = fetch,
    wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
) {
    if (!/^[a-zA-Z0-9]+$/.test(uuid || "")) throw new Error("Missing or invalid Coolify deployment configuration.");
    assertDockerTag(tag, "staging-");
    const { api } = createCoolifyClient({ url, token, request });
    const applicationPath = `/applications/${encodeURIComponent(uuid)}`;
    await requireImageApplication(api, applicationPath);
    await api(applicationPath, "PATCH", { docker_registry_image_tag: tag });
    const result = await api(`/deploy?uuid=${encodeURIComponent(uuid)}`, "POST");
    const deployment = result.deployments?.[0]?.deployment_uuid;
    if (typeof deployment !== "string" || !/^[a-zA-Z0-9]+$/.test(deployment))
        throw new Error("Coolify did not return a deployment UUID.");
    return waitForDeployment({ api, deployment, healthUrl: STAGING_HEALTH_URL, request }, wait);
}

if (require.main === module) {
    const config = {
        url: process.env.COOLIFY_URL,
        token: process.env.COOLIFY_TOKEN,
        uuid: process.env.COOLIFY_STAGING_WEB_APP_UUID,
    };
    const command = process.argv[2];
    const run = async () => {
        if (command === "open") {
            const result = await openPreview({
                ...config,
                pullRequestId: process.env.PR_NUMBER,
                pullRequestHtmlUrl: process.env.PR_URL,
                dockerTag: process.env.IMAGE_TAG,
            });
            console.log(`Preview deployed at ${result.domain}`);
            return;
        }
        if (command === "close") {
            await closePreview({ ...config, pullRequestId: process.env.PR_NUMBER });
            console.log("Preview deleted.");
            return;
        }
        if (command === "deploy") {
            await deployStagingWeb({ ...config, tag: process.env.IMAGE_TAG });
            console.log("Staging web deployed.");
            return;
        }
        throw new Error("Use open, close or deploy.");
    };
    run().catch((error) => {
        console.error(error.message);
        process.exitCode = 1;
    });
}

module.exports = { openPreview, closePreview, deployStagingWeb };
