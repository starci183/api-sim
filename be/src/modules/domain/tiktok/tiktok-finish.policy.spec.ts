import { Test } from "@nestjs/testing"
import type { TiktokPublish } from "./tiktok.contracts"
import { isOpen, isProcessing } from "./tiktok-finish.policy"

const SUBJECT: unique symbol = Symbol("tiktok.finish.policy")

/** The functions under test. */
interface Subject {
    readonly isOpen: typeof isOpen
    readonly isProcessing: typeof isProcessing
}

/** The functions of the policy, resolved through a testing module. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [{ provide: SUBJECT, useValue: { isOpen, isProcessing } }],
    }).compile()
    return moduleRef.get<Subject>(SUBJECT)
}

const publish = (status: TiktokPublish["status"]): TiktokPublish => ({
    id: "v_pub_url~v2.1",
    profileId: "p-an",
    kind: "direct",
    source: "PULL_FROM_URL",
    title: "",
    privacy: "SELF_ONLY",
    at: "2026-01-15T03:00:00.000Z",
    videoBytes: 0,
    uploadedBytes: 0,
    status,
    failReason: null,
    videoId: null,
    deliveryId: null,
})

describe("where a publish stands", () => {
    it("can move on until it is complete or failed", async () => {
        const subject = await build()
        const statuses = [
            "PROCESSING_UPLOAD",
            "PROCESSING_DOWNLOAD",
            "SEND_TO_USER_INBOX",
            "PUBLISH_COMPLETE",
            "FAILED",
        ] as const

        expect(statuses.map((status) => subject.isOpen(publish(status)))).toEqual([true, true, true, false, false])
        expect(statuses.map((status) => subject.isProcessing(publish(status)))).toEqual([
            true,
            true,
            false,
            false,
            false,
        ])
    })
})
