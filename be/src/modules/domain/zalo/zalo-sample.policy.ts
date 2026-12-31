import { ZaloErrorCode } from "./errors/zalo.error"
import type { SimulationAction, SimulationContext } from "@modules/platform/simulation-vendor"
import { ZALO_MESSAGES } from "./messages/zalo.messages"
import { addMessage } from "./zalo-chat.policy"
import { knownChat } from "./zalo-customer.policy"
import { zaloInput, zaloRefused } from "./zalo-input.policy"
import type { ZaloStore } from "./zalo-store.contracts"
import { zaloSampleSchema } from "./zalo.schema"

/**
 * The simulator writes to the customer in the place of an app that is not there, so a demo without one still reads as a talk.
 * No webhook tells of it, and it is refused once an app is connected: a sample must never pass for the app's own answer.
 */
const sampleAnswer = (input: unknown, context: SimulationContext<ZaloStore>) => {
    const { profileId, text } = zaloInput(input, zaloSampleSchema, '{"profileId": text, "text": text}')
    if (context.settings.webhookUrl !== "")
        throw zaloRefused("An app is connected here; it answers by itself.", ZaloErrorCode.AppConnected)
    const chat = knownChat(context, profileId)
    const draft = { from: "oa", kind: "text", text, url: null, fileName: null, location: null, isSample: true } as const
    return { deliveryIds: [], result: addMessage(context, chat, draft, () => null) }
}

/** The one thing at Zalo no person does: the simulator answers. */
export const ZALO_SAMPLE_ACTION: SimulationAction<ZaloStore> = {
    name: "sample-answer",
    summary:
        "The simulator writes a sample answer to a customer in the place of an app; only while no app is connected.",
    input: zaloSampleSchema,
    example: { profileId: "p-an", text: ZALO_MESSAGES.vi["example.sample"] ?? "" },
    run: sampleAnswer,
}
