import { Test } from "@nestjs/testing"
import { isRecord } from "@modules/platform/primitives"
import {
    createSimulationHarness,
    simulationProviders,
    type SimulationHarness,
    stopSimulations,
} from "@tests/fixtures/builders/simulation-harness.builder"
import { TIKTOK_VENDOR } from "./tiktok-vendor.policy"

const SUBJECT: unique symbol = Symbol("tiktok.vendor.policy")

/** The vendor, resolved through a testing module, running on the simulation harness. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useFactory: () => TIKTOK_VENDOR }, ...simulationProviders(TIKTOK_VENDOR)],
    }).compile()
    return createSimulationHarness(moduleRef, moduleRef.get<typeof TIKTOK_VENDOR>(SUBJECT))
}

/** One member of an answer. */
const at = (value: unknown, name: string): unknown => (isRecord(value) ? value[name] : undefined)

const REDIRECT = "http://127.0.0.1:3000/tiktok/callback"

/** Signs a sample person in as an app does, and answers the token body. */
const connect = async (sim: SimulationHarness, scope: string, profileId = "p-an") => {
    const { clientKey = "", clientSecret = "" } = sim.settings.values
    const page = await sim.call("GET", "/v2/auth/authorize/", {
        query: { client_key: clientKey, redirect_uri: REDIRECT, scope, response_type: "code" },
    })
    const requestId = new URL(page.headers.location ?? "").searchParams.get("request")
    const { result } = await sim.act("sign-in", { requestId, allow: true, profileId })
    const code = new URL(String(at(result, "redirectTo"))).searchParams.get("code") ?? ""
    const token = await sim.call("POST", "/v2/oauth/token/", {
        form: {
            client_key: clientKey,
            client_secret: clientSecret,
            grant_type: "authorization_code",
            code,
            redirect_uri: REDIRECT,
        },
    })
    return token.json
}

/** The headers of a signed-in call. */
const bearer = (token: unknown) => ({ authorization: `Bearer ${String(at(token, "access_token"))}` })

const MB = 1_048_576
const flags = { brand_content_toggle: false, brand_organic_toggle: false }

const call = (sim: SimulationHarness, token: unknown, path: string, json: unknown) =>
    sim.call("POST", `/v2/post/publish/${path}/`, { headers: bearer(token), json })

const errorOf = (json: unknown) => at(at(json, "error"), "code")

afterEach(stopSimulations)

describe("content posting", () => {
    it("lets an unaudited app post privately only", async () => {
        const sim = await build()
        const token = await connect(sim, "video.publish")
        const init = (privacy: string) =>
            call(sim, token, "video/init", {
                post_info: { privacy_level: privacy, ...flags },
                source_info: { source: "PULL_FROM_URL", video_url: "https://media.example.test/a.mp4" },
            })

        const open = await init("PUBLIC_TO_EVERYONE")
        const option = await init("FOLLOWER_OF_CREATOR")
        await sim.configure({ audited: "true" })
        const audited = await init("PUBLIC_TO_EVERYONE")
        const info = await call(sim, token, "creator_info/query", {})

        expect([open.status, errorOf(open.json)]).toEqual([403, "unaudited_client_can_only_post_to_private_accounts"])
        expect(errorOf(option.json)).toBe("privacy_level_option_mismatch")
        expect(audited.status).toBe(200)
        expect(at(info.json, "data")).toMatchObject({ creator_username: "tiemmau" })
        await sim.close()
    })

    it("takes a file in chunks and then shows the public post", async () => {
        const sim = await build()
        const token = await connect(sim, "video.publish")
        await sim.configure({ audited: "true", autoFinish: "false" })
        const size = 10 * MB + 3
        const started = await call(sim, token, "video/init", {
            post_info: { privacy_level: "PUBLIC_TO_EVERYONE", title: "Mau", ...flags },
            source_info: { source: "FILE_UPLOAD", video_size: size, chunk_size: 5 * MB, total_chunk_count: 2 },
        })
        const publishId = at(at(started.json, "data"), "publish_id")
        const url = String(at(at(started.json, "data"), "upload_url"))
        const put = (first: number, last: number) =>
            sim.call("PUT", url, {
                headers: { "content-range": `bytes ${first}-${last}/${size}` },
                body: Buffer.alloc(last - first + 1),
            })

        const early = sim.act("publish-finish", { publishId })
        await expect(early).rejects.toMatchObject({ code: "TIKTOK_UPLOAD_UNFINISHED" })
        const skipped = await put(5 * MB, size - 1)
        const one = await put(0, 5 * MB - 1)
        const two = await put(5 * MB, size - 1)
        await sim.act("publish-finish", { publishId })
        const status = await call(sim, token, "status/fetch", { publish_id: publishId })

        expect([skipped.status, one.status, two.status]).toEqual([416, 206, 201])
        expect(at(status.json, "data")).toMatchObject({ status: "PUBLISH_COMPLETE", uploaded_bytes: size })
        expect(at(at(status.json, "data"), "publicaly_available_post_id")).toHaveLength(1)
        expect(sim.received).toHaveLength(1)
        await sim.close()
    })
})

describe("content posting, the inbox and refusals", () => {
    it("delivers an upload to the inbox, and fails one with the chosen reason", async () => {
        const sim = await build()
        const token = await connect(sim, "video.upload")
        const source = { source: "PULL_FROM_URL", video_url: "https://media.example.test/a.mp4" }
        const inbox = async () => {
            const started = await call(sim, token, "inbox/video/init", { source_info: source })
            return at(at(started.json, "data"), "publish_id")
        }
        const statusOf = async (publishId: unknown) =>
            at((await call(sim, token, "status/fetch", { publish_id: publishId })).json, "data")

        const delivered = await inbox()
        await sim.forward(5000)
        const failed = await inbox()
        await sim.act("publish-finish", { publishId: failed, failReason: "video_pull_failed" })

        expect(await statusOf(delivered)).toMatchObject({ status: "SEND_TO_USER_INBOX" })
        expect(await statusOf(failed)).toMatchObject({ status: "FAILED", fail_reason: "video_pull_failed" })
        await expect(new Response(sim.received[0]?.body).json()).resolves.toMatchObject({
            event: "video.upload.failed",
        })
        await sim.close()
    })

    it("refuses a bad body, bad chunks, a missing scope and a publish of somebody else", async () => {
        const sim = await build()
        const writer = await connect(sim, "video.publish")
        const other = await connect(sim, "video.upload", "p-binh")
        const file = { source: "FILE_UPLOAD", video_size: 6 * MB, chunk_size: MB, total_chunk_count: 6 }

        const chunks = await call(sim, writer, "video/init", {
            post_info: { privacy_level: "SELF_ONLY", ...flags },
            source_info: file,
        })
        const body = await call(sim, writer, "video/init", {})
        const scope = await call(sim, writer, "inbox/video/init", { source_info: file })
        const unknown = await call(sim, writer, "status/fetch", { publish_id: "nope" })
        const started = await call(sim, other, "inbox/video/init", {
            source_info: { ...file, chunk_size: 6 * MB, total_chunk_count: 1 },
        })
        const theirs = await call(sim, writer, "status/fetch", {
            publish_id: at(at(started.json, "data"), "publish_id"),
        })

        expect([errorOf(chunks.json), errorOf(body.json)]).toEqual(["invalid_param", "invalid_param"])
        expect(errorOf(scope.json)).toBe("scope_not_authorized")
        expect(errorOf(unknown.json)).toBe("invalid_publish_id")
        expect(errorOf(theirs.json)).toBe("token_not_authorized_for_specified_publish_id")
        await sim.close()
    })
})
