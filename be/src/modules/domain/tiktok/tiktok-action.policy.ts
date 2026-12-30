import type { SimulationAction, SimulationContext } from "@modules/platform/simulation-vendor"
import { TiktokError, TiktokErrorCode } from "./errors/tiktok.error"
import type { TiktokState } from "./tiktok.contracts"
import { openAccountOf } from "./tiktok-account.policy"
import { completePublish, failPublish, isOpen } from "./tiktok-finish.policy"
import { TIKTOK_MESSAGES } from "./messages/tiktok.messages"
import { tiktokSamplePublish } from "./tiktok-sample.policy"
import { tiktokEvent } from "./tiktok-webhook.policy"
import {
    tiktokFinishSchema,
    tiktokRevokeSchema,
    tiktokSampleSchema,
    tiktokSignInSchema,
    type TiktokReader,
} from "./tiktok.schema"
import { TIKTOK_FAIL_REASONS } from "./tiktok.templates"

// guess: the lifetime of a code is not documented
const CODE_LIFETIME_MS = 10 * 60 * 1000
const CODE_HEX = 32
// the reason TikTok gives when the person disconnects the app
const DISCONNECTED = 1

const refused = (message: string, code: TiktokErrorCode = TiktokErrorCode.InputInvalid): TiktokError =>
    new TiktokError({ code, params: { message } })

const read = <T>(input: unknown, schema: TiktokReader<T>, shape: string): T => {
    const parsed = schema.safeParse(input)
    if (!parsed.success) throw refused(`Send ${shape}.`)
    return parsed.data
}

const signIn = (input: unknown, context: SimulationContext<TiktokState>) => {
    const shape = '{"requestId": text, "allow": true or false, "profileId"?: text, "scopes"?: texts}'
    const { requestId, allow, profileId, scopes } = read(input, tiktokSignInSchema, shape)
    const pending = context.state.signInRequests.find((candidate) => candidate.id === requestId)
    if (!pending) throw refused("This sign-in page is no longer open.", TiktokErrorCode.PageClosed)
    const target = new URL(pending.redirectUri)
    if (allow) {
        const people = [context.state.shopProfileId, ...context.profiles.map(({ id }) => id)]
        if (profileId === undefined || !people.includes(profileId))
            throw refused("Choose a profile.", TiktokErrorCode.ProfileNotChosen)
        const granted = scopes ?? pending.scopes
        if (granted.length === 0 || !granted.every((scope) => pending.scopes.includes(scope)))
            throw refused(
                "Allow at least one of the scopes the app asked for, and no other.",
                TiktokErrorCode.ScopesRefused,
            )
        openAccountOf(context, profileId)
        const code = context.randomHex(CODE_HEX)
        context.state.codes.push({
            code,
            redirectUri: pending.redirectUri,
            profileId,
            scopes: granted,
            codeChallenge: pending.codeChallenge,
            expiresAt: new Date(context.now().getTime() + CODE_LIFETIME_MS).toISOString(),
        })
        target.searchParams.set("code", code)
        target.searchParams.set("scopes", granted.join(","))
    } else {
        target.searchParams.set("error", "access_denied")
        target.searchParams.set("error_description", "The user denied the request")
    }
    if (pending.state !== null) target.searchParams.set("state", pending.state)
    context.state.signInRequests = context.state.signInRequests.filter((candidate) => candidate !== pending)
    return { deliveryIds: [], result: { redirectTo: target.toString() } }
}

const publishFinish = (input: unknown, context: SimulationContext<TiktokState>) => {
    const shape = '{"publishId": text, "failReason"?: text}'
    const { publishId, failReason } = read(input, tiktokFinishSchema, shape)
    const publish = context.state.publishes.find((candidate) => candidate.id === publishId)
    if (!publish || !isOpen(publish))
        throw refused("There is no publish waiting with this id.", TiktokErrorCode.PublishMissing)
    if (failReason !== undefined && !TIKTOK_FAIL_REASONS.includes(failReason))
        throw refused(
            `failReason must be one of: ${TIKTOK_FAIL_REASONS.join(", ")}.`,
            TiktokErrorCode.FailReasonUnknown,
        )
    if (failReason === undefined && publish.source === "FILE_UPLOAD" && publish.uploadedBytes < publish.videoBytes)
        throw refused("The app has not uploaded the whole file yet.", TiktokErrorCode.UploadUnfinished)
    const deliveryId =
        failReason === undefined ? completePublish(context, publish) : failPublish(context, publish, failReason)
    return { deliveryIds: deliveryId === null ? [] : [deliveryId], result: publish }
}

const revoke = (input: unknown, context: SimulationContext<TiktokState>) => {
    const { profileId } = read(input, tiktokRevokeSchema, '{"profileId": text}')
    const { state } = context
    if (!state.grants.some((grant) => grant.profileId === profileId))
        throw refused("This person has not connected.", TiktokErrorCode.NotConnected)
    state.grants = state.grants.filter((grant) => grant.profileId !== profileId)
    state.codes = state.codes.filter((code) => code.profileId !== profileId)
    for (const publish of state.publishes) {
        if (publish.profileId !== profileId || !isOpen(publish)) continue
        publish.status = "FAILED"
        publish.failReason = "auth_removed"
    }
    const deliveryId = tiktokEvent(context, "authorization.removed", profileId, { reason: DISCONNECTED })
    return { deliveryIds: deliveryId === null ? [] : [deliveryId], result: { profileId } }
}

/** What the person at the screen does at TikTok. */
export const TIKTOK_ACTIONS: ReadonlyArray<SimulationAction<TiktokState>> = [
    {
        name: "sign-in",
        summary: "A person answers the TikTok sign-in page the app opened.",
        input: tiktokSignInSchema,
        example: { requestId: "the id of a pending sign-in page", allow: true, profileId: "p-an" },
        run: signIn,
    },
    {
        name: "publish-finish",
        summary: "TikTok finishes processing a video the app published, well or with a reason it failed.",
        input: tiktokFinishSchema,
        example: { publishId: "the id of a waiting publish" },
        run: publishFinish,
    },
    {
        name: "revoke",
        summary: "A person removes the app in TikTok, and the app is told.",
        input: tiktokRevokeSchema,
        example: { profileId: "the id of a profile that allowed the app" },
        run: revoke,
    },
    {
        name: "sample-publish",
        summary: "The simulator publishes a sample video in the place of an app; only while no app is connected.",
        input: tiktokSampleSchema,
        example: { profileId: "p-an", title: TIKTOK_MESSAGES.vi["seed.videoPacking"] ?? "" },
        run: tiktokSamplePublish,
    },
]
