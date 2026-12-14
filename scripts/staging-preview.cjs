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
    { url, token, accessClientId, accessClientSecret, uuid, pullRequestId, pullRequestHtmlUrl, dockerTag },
    request = fetch,
    wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
) {
    if (!/^[a-zA-Z0-9]+$/.test(uuid || "")) throw new Error("Missing or invalid Coolify deployment configuration.");
    assertPreviewId(pullRequestId);
    assertDockerTag(dockerTag, `pr-${pullRequestId}-`);
    assertPullRequestUrl(pullRequestHtmlUrl, pullRequestId);
    const { api } = createCoolifyClient({ url, token, accessClientId, accessClientSecret, request });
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
async function closePreview({ url, token, accessClientId, accessClientSecret, uuid, pullRequestId }, request = fetch) {
    if (!/^[a-zA-Z0-9]+$/.test(uuid || "")) throw new Error("Missing or invalid Coolify deployment configuration.");
    assertPreviewId(pullRequestId);
    const { api } = createCoolifyClient({ url, token, accessClientId, accessClientSecret, request });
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
    { url, token, accessClientId, accessClientSecret, uuid, tag },
    request = fetch,
    wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
) {
    if (!/^[a-zA-Z0-9]+$/.test(uuid || "")) throw new Error("Missing or invalid Coolify deployment configuration.");
    assertDockerTag(tag, "staging-");
    const { api } = createCoolifyClient({ url, token, accessClientId, accessClientSecret, request });
    const applicationPath = `/applications/${encodeURIComponent(uuid)}`;
    await requireImageApplication(api, applicationPath);
    await api(applicationPath, "PATCH", { docker_registry_image_tag: tag });
    const result = await api(`/deploy?uuid=${encodeURIComponent(uuid)}`, "POST");
    const deployment = result.deployments?.[0]?.deployment_uuid;
    if (typeof deployment !== "string" || !/^[a-zA-Z0-9]+$/.test(deployment))
        throw new Error("Coolify did not return a deployment UUID.");
    return waitForDeployment({ api, deployment, healthUrl: STAGING_HEALTH_URL, request }, wait);
}

const PREVIEW_COMMENT_MARKER = "<!-- gamenode-staging-preview -->";

function assertRepository(repository) {
    const parts = String(repository ?? "").split("/");
    if (parts.length !== 2 || parts.some((part) => !/^[\w.-]+$/.test(part) || /^\.+$/.test(part)))
        throw new Error("Invalid GitHub repository.");
}

function assertPreviewUrl(previewUrl, pullRequestId) {
    if (previewUrl !== `https://pr-${pullRequestId}.gamenode.app`) throw new Error("Invalid preview URL.");
}

function githubClient({ token, repository, request = fetch }) {
    assertRepository(repository);
    if (!token) throw new Error("Missing GitHub token.");
    async function api(path, method = "GET", body) {
        const response = await request(`https://api.github.com/repos/${repository}${path}`, {
            method,
            redirect: "error",
            headers: {
                Authorization: `Bearer ${token}`,
                Accept: "application/vnd.github+json",
                "X-GitHub-Api-Version": "2022-11-28",
                "User-Agent": "gamenode-staging-preview",
            },
            body: body && JSON.stringify(body),
            signal: AbortSignal.timeout(30000),
        });
        if (!response.ok) throw new Error(`GitHub ${method} ${path} failed: HTTP ${response.status}`);
        return response.status === 204 ? {} : response.json();
    }
    return { api };
}

async function findPreviewComment(api, pullRequestId) {
    for (let page = 1; page <= 10; page++) {
        const comments = await api(`/issues/${pullRequestId}/comments?per_page=100&page=${page}`);
        if (!Array.isArray(comments)) throw new Error("GitHub returned an invalid comment list.");
        const comment = comments.find(
            (entry) => typeof entry.body === "string" && entry.body.startsWith(PREVIEW_COMMENT_MARKER),
        );
        if (comment) return comment;
        if (comments.length < 100) return null;
    }
    return null;
}

function previewCommentBody({ previewUrl, commit }) {
    const lines = [PREVIEW_COMMENT_MARKER, `**Staging preview:** ${previewUrl}`];
    if (commit) lines.push("", `Commit \`${commit}\` · shared staging API and database, updated on every push.`);
    return `${lines.join("\n")}\n`;
}

/**
 * Keeps exactly one preview comment per pull request: creates it on the first
 * deploy, updates the same comment on later pushes, and marks it as removed
 * when the pull request closes.
 */
async function publishPreviewComment(
    { token, repository, pullRequestId, previewUrl, commit, removed = false },
    request = fetch,
) {
    assertPreviewId(pullRequestId);
    if (!removed) assertPreviewUrl(previewUrl, pullRequestId);
    if (commit && !/^[a-f0-9]{7,40}$/.test(commit)) throw new Error("Invalid commit SHA.");
    const { api } = githubClient({ token, repository, request });
    const existing = await findPreviewComment(api, pullRequestId);
    const body = removed
        ? `${PREVIEW_COMMENT_MARKER}\n**Staging preview removed.** This pull request is closed.\n`
        : previewCommentBody({ previewUrl, commit });
    if (existing) return api(`/issues/comments/${existing.id}`, "PATCH", { body });
    return removed ? null : api(`/issues/${pullRequestId}/comments`, "POST", { body });
}

if (require.main === module) {
    const config = {
        url: process.env.COOLIFY_URL,
        token: process.env.COOLIFY_TOKEN,
        accessClientId: process.env.CF_ACCESS_CLIENT_ID,
        accessClientSecret: process.env.CF_ACCESS_CLIENT_SECRET,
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
        if (command === "comment" || command === "uncomment") {
            await publishPreviewComment({
                token: process.env.GITHUB_TOKEN,
                repository: process.env.GITHUB_REPOSITORY,
                pullRequestId: process.env.PR_NUMBER,
                previewUrl: process.env.PREVIEW_URL,
                commit: process.env.COMMIT_SHA,
                removed: command === "uncomment",
            });
            console.log(command === "uncomment" ? "Preview comment marked as removed." : "Preview comment published.");
            return;
        }
        throw new Error("Use open, close, deploy, comment or uncomment.");
    };
    run().catch((error) => {
        console.error(error.message);
        process.exitCode = 1;
    });
}

module.exports = {
    openPreview,
    closePreview,
    deployStagingWeb,
    publishPreviewComment,
    PREVIEW_COMMENT_MARKER,
};
