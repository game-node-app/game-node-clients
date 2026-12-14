const assert = require("node:assert/strict");
const { test } = require("node:test");
const {
    openPreview,
    closePreview,
    deployStagingWeb,
    publishPreviewComment,
    PREVIEW_COMMENT_MARKER,
} = require("./staging-preview.cjs");

const sha = "a".repeat(40);
const config = {
    url: "https://coolify.example.test",
    token: "test-token",
    accessClientId: "access-client-id",
    accessClientSecret: "access-client-secret",
    uuid: "webapp",
};
const previewConfig = {
    ...config,
    pullRequestId: "42",
    pullRequestHtmlUrl: "https://github.com/game-node-app/game-node-clients/pull/42",
    dockerTag: `pr-42-${sha}`,
};

function mockRequest({
    image = "lamarcke/game-node-web",
    deployment = "preview1",
    status = "finished",
    healthStatus = 200,
} = {}) {
    const calls = [];
    const request = async (url, options = {}) => {
        calls.push({ url, ...options });
        if (url.endsWith("/applications/webapp") && options.method === "GET")
            return Response.json({
                build_pack: "dockerimage",
                docker_registry_image_name: image,
            });
        if (url.endsWith("/previews") && options.method === "POST")
            return Response.json({
                deployment_uuid: deployment,
                preview: { domains: "https://pr-42.gamenode.app" },
            });
        if (url.endsWith("/previews/42") && options.method === "DELETE")
            return Response.json({ message: "Preview deleted." });
        if (options.method === "PATCH") return Response.json({});
        if (url.includes("/deploy?")) return Response.json({ deployments: [{ deployment_uuid: deployment }] });
        if (url.includes("/deployments/")) return Response.json({ status });
        if (url === "https://pr-42.gamenode.app") return new Response("", { status: healthStatus });
        if (url === "https://staging.gamenode.app") return new Response("", { status: healthStatus });
        throw new Error(`Unexpected request ${url}`);
    };
    return { calls, request };
}

test("opens a preview with the PR image tag and waits for its deployment", async () => {
    const { calls, request } = mockRequest();
    assert.deepEqual(await openPreview(previewConfig, request, async () => {}), {
        deployment: "preview1",
        domain: "https://pr-42.gamenode.app",
    });
    const created = calls.find((call) => call.url.endsWith("/previews") && call.method === "POST");
    assert.deepEqual(JSON.parse(created.body), {
        pull_request_id: "42",
        pull_request_html_url: previewConfig.pullRequestHtmlUrl,
        docker_tag: previewConfig.dockerTag,
        force: true,
        instant_deploy: true,
    });
    assert.equal(calls.at(-1).url.includes("/deployments/"), true);
    assert.ok(calls.every((call) => call.redirect === "error"));
    assert.ok(
        calls
            .filter((call) => call.url.startsWith(config.url))
            .every(
                (call) =>
                    call.headers["CF-Access-Client-Id"] === config.accessClientId &&
                    call.headers["CF-Access-Client-Secret"] === config.accessClientSecret,
            ),
    );
});

test("closes the preview of the pull request", async () => {
    const { calls, request } = mockRequest();
    await closePreview({ ...config, pullRequestId: "42" }, request);
    const deleted = calls.find((call) => call.method === "DELETE");
    assert.ok(deleted.url.endsWith("/applications/webapp/previews/42"));
});

test("closing an absent preview is not an error", async () => {
    const request = async (url, options = {}) => {
        if (url.endsWith("/applications/webapp") && options.method === "GET")
            return Response.json({
                build_pack: "dockerimage",
                docker_registry_image_name: "lamarcke/game-node-web",
            });
        return new Response("", { status: 404 });
    };
    await closePreview({ ...config, pullRequestId: "43" }, request);
});

test("deploys the staging site with its own health check", async () => {
    const { calls, request } = mockRequest();
    assert.equal(await deployStagingWeb({ ...config, tag: `staging-${sha}` }, request, async () => {}), "preview1");
    assert.deepEqual(JSON.parse(calls.find((call) => call.method === "PATCH").body), {
        docker_registry_image_tag: `staging-${sha}`,
    });
    assert.equal(calls.at(-1).url, "https://staging.gamenode.app");
});

test("rejects wrong targets, failed deployments and unsafe input without side effects", async () => {
    await assert.rejects(openPreview(previewConfig, mockRequest({ image: "other/image" }).request));
    await assert.rejects(openPreview(previewConfig, mockRequest({ status: "failed" }).request));
    await assert.rejects(openPreview(previewConfig, mockRequest({ deployment: "../deploy?uuid=other" }).request));
    for (const invalid of [
        { ...previewConfig, uwu: true, pullRequestId: "42/../../deploy" },
        { ...previewConfig, dockerTag: `staging-${sha}` },
        { ...previewConfig, dockerTag: `pr-43-${sha}` },
        {
            ...previewConfig,
            pullRequestHtmlUrl: "https://evil.example.test/game-node-app/x/pull/42",
        },
        { ...config, url: "http://coolify.example.test", pullRequestId: "42" },
        { ...config, uuid: "webapp/../../deploy", pullRequestId: "42" },
    ]) {
        const { calls, request } = mockRequest();
        await assert.rejects(
            openPreview(invalid, request).catch(() => {
                throw new Error("rejected");
            }),
        );
        assert.equal(calls.length, 0);
    }
});

const commentConfig = {
    token: "gh-token",
    repository: "game-node-app/game-node-clients",
    pullRequestId: "42",
    previewUrl: "https://pr-42.gamenode.app",
    commit: "a".repeat(40),
};

function mockGithub({ comments = [], patched = true } = {}) {
    const calls = [];
    const request = async (url, options = {}) => {
        calls.push({ url, ...options });
        if (url.includes("/issues/42/comments?") && options.method === "GET") return Response.json(comments);
        if (url.endsWith("/issues/42/comments") && options.method === "POST") return Response.json({ id: 1000 });
        if (url.includes("/issues/comments/") && options.method === "PATCH")
            return patched ? Response.json({ id: 999 }) : new Response("", { status: 403 });
        throw new Error(`Unexpected request ${url}`);
    };
    return { calls, request };
}

test("creates the preview comment on the pull request", async () => {
    const { calls, request } = mockGithub();
    await publishPreviewComment(commentConfig, request);
    const created = calls.find((call) => call.method === "POST");
    assert.ok(created.url.endsWith("/repos/game-node-app/game-node-clients/issues/42/comments"));
    const body = JSON.parse(created.body).body;
    assert.ok(body.startsWith(PREVIEW_COMMENT_MARKER));
    assert.ok(body.includes("https://pr-42.gamenode.app"));
    assert.ok(body.includes("aaaaaaaaaaa"));
    assert.equal(calls.filter((call) => call.method === "POST").length, 1);
});

test("updates the existing preview comment instead of adding another", async () => {
    const body = `${PREVIEW_COMMENT_MARKER}\n**Staging preview:** https://pr-42.gamenode.app\n`;
    const { calls, request } = mockGithub({ comments: [{ id: 999, body }] });
    await publishPreviewComment(commentConfig, request);
    assert.equal(calls.filter((call) => call.method === "POST").length, 0);
    const patched = calls.find((call) => call.method === "PATCH");
    assert.ok(patched.url.endsWith("/issues/comments/999"));
    assert.ok(JSON.parse(patched.body).body.includes("https://pr-42.gamenode.app"));
});

test("marks the comment as removed when the pull request closes", async () => {
    const body = `${PREVIEW_COMMENT_MARKER}\n**Staging preview:** https://pr-42.gamenode.app\n`;
    const { calls, request } = mockGithub({ comments: [{ id: 999, body }] });
    await publishPreviewComment({ ...commentConfig, removed: true }, request);
    const patched = calls.find((call) => call.method === "PATCH");
    assert.ok(JSON.parse(patched.body).body.includes("preview removed"));
    assert.equal(calls.filter((call) => call.method === "POST").length, 0);
});

test("does not comment on removal when no preview comment exists", async () => {
    const { calls, request } = mockGithub();
    await publishPreviewComment({ ...commentConfig, removed: true }, request);
    assert.equal(calls.filter((call) => call.method !== "GET").length, 0);
});

test("rejects unsafe comment configuration and API errors", async () => {
    for (const invalid of [
        { ...commentConfig, repository: "game-node-app/../evil" },
        { ...commentConfig, pullRequestId: "42/../1" },
        { ...commentConfig, previewUrl: "https://pr-43.gamenode.app" },
        { ...commentConfig, previewUrl: "https://evil.example.test" },
        { ...commentConfig, commit: "not-a-sha" },
        { ...commentConfig, token: "" },
    ]) {
        const { calls, request } = mockGithub();
        await assert.rejects(publishPreviewComment(invalid, request));
        assert.equal(calls.length, 0);
    }
    await assert.rejects(
        publishPreviewComment(
            commentConfig,
            mockGithub({
                comments: [{ id: 999, body: `${PREVIEW_COMMENT_MARKER}\nold\n` }],
                patched: false,
            }).request,
        ),
        /HTTP 403/,
    );
});
