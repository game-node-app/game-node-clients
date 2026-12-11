const assert = require("node:assert/strict");
const { test } = require("node:test");
const { syncStagingApi, latestPublishedTag } = require("./staging-api.cjs");

const tag = "b".repeat(40);
const previousTag = "a".repeat(40);
const config = {
    url: "https://coolify.example.test",
    token: "test-token",
    uuid: "apiapp",
    tag,
};

function mockRequest({
    currentTag = previousTag,
    image = "lamarcke/game-node-server",
    status = "finished",
    tags = [tag],
    healthStatus = 200,
    dockerHubStatus = 200,
    currentTagValue = true,
} = {}) {
    const calls = [];
    const request = async (url, options = {}) => {
        calls.push({ url, ...options });
        if (url.startsWith("https://hub.docker.com/"))
            return Response.json({ results: tags.map((name) => ({ name })) }, { status: dockerHubStatus });
        if (url.endsWith("/applications/apiapp") && options.method === "GET")
            return Response.json({
                build_pack: "dockerimage",
                docker_registry_image_name: image,
                ...(currentTagValue ? { docker_registry_image_tag: currentTag } : {}),
            });
        if (options.method === "PATCH") return Response.json({});
        if (url.includes("/deploy?")) return Response.json({ deployments: [{ deployment_uuid: "deployment1" }] });
        if (url.includes("/deployments/")) return Response.json({ status });
        if (url === "https://staging-api.gamenode.app/v1/health") return new Response("", { status: healthStatus });
        throw new Error(`Unexpected request ${url}`);
    };
    return { calls, request };
}

test("deploys the newest published API image and waits for health", async () => {
    const { calls, request } = mockRequest({ tags: [tag, "latest", "1.2.3"] });
    assert.deepEqual(await syncStagingApi(config, request, async () => {}), {
        updated: true,
        tag,
        deployment: "deployment1",
    });
    assert.deepEqual(JSON.parse(calls.find((call) => call.method === "PATCH").body), {
        docker_registry_image_tag: tag,
    });
    assert.equal(calls.find((call) => call.url.includes("/deploy?")).method, "POST");
    assert.equal(calls.at(-1).url, "https://staging-api.gamenode.app/v1/health");
    assert.ok(calls.every((call) => call.redirect === "error"));
});

test("keeps staging untouched when it already runs the newest image", async () => {
    const { calls, request } = mockRequest({ currentTag: tag });
    assert.deepEqual(await syncStagingApi(config, request), { updated: false, tag });
    assert.equal(calls.filter((call) => call.method === "PATCH").length, 0);
    assert.equal(
        calls.some((call) => call.url.includes("/deploy?")),
        false,
    );
});

test("uses an explicit tag without asking Docker Hub", async () => {
    const { calls, request } = mockRequest({ currentTag: previousTag });
    await syncStagingApi(config, request, async () => {});
    assert.equal(
        calls.some((call) => call.url.startsWith("https://hub.docker.com/")),
        false,
    );
});

test("restores the previous tag when the deployment fails", async () => {
    const { calls, request } = mockRequest({ status: "failed" });
    await assert.rejects(
        syncStagingApi(config, request, async () => {}),
        /deployment failed/,
    );
    const patched = calls
        .filter((call) => call.method === "PATCH")
        .map((call) => JSON.parse(call.body).docker_registry_image_tag);
    assert.deepEqual(patched, [tag, previousTag]);
});

test("restores the previous tag when the image is unhealthy", async () => {
    const { calls, request } = mockRequest({ healthStatus: 503 });
    await assert.rejects(
        syncStagingApi(config, request, async () => {}),
        /health check failed/,
    );
    const patched = calls
        .filter((call) => call.method === "PATCH")
        .map((call) => JSON.parse(call.body).docker_registry_image_tag);
    assert.deepEqual(patched, [tag, previousTag]);
});

test("rejects when Docker Hub only has moving tags", async () => {
    await assert.rejects(
        latestPublishedTag({ request: mockRequest({ tags: ["latest", "1.2.3"] }).request }),
        /no published API image/,
    );
});

test("reads the newest commit tag, not the release tags", async () => {
    const { request } = mockRequest({ tags: ["latest", tag] });
    assert.equal(await latestPublishedTag({ request }), tag);
});

test("rejects unsafe configuration and API errors", async () => {
    for (const invalid of [
        { ...config, uuid: "apiapp/../../deploy" },
        { ...config, tag: `${tag}\n` },
        { ...config, tag: "sha-" + tag },
    ]) {
        const { calls, request } = mockRequest();
        await assert.rejects(syncStagingApi(invalid, request));
        assert.equal(calls.length, 0);
    }
    await assert.rejects(latestPublishedTag({ request: mockRequest({ dockerHubStatus: 500 }).request }), /HTTP 500/);
    await assert.rejects(
        syncStagingApi(config, mockRequest({ image: "attacker/image" }).request),
        /staging API Docker image/,
    );
});
