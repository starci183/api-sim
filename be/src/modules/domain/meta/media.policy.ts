import {
    SAMPLE_PICTURE,
    type SimulationContext,
    type SimulationPicture,
    type SimulationRequest,
    type SimulationResponse,
} from "@modules/platform/simulation"
import type { MetaAttachment, MetaState } from "./meta.contracts"

const KEPT = 50

/** An address of an invented file on the vendor port; the app's own URLs are not stored. */
export const mediaUrl = (context: SimulationContext<MetaState>, name: string): string =>
    `${context.origin}/_media/${name}.png`

/** A new invented file of a kind. */
export const newAttachment = (context: SimulationContext<MetaState>, type: MetaAttachment["type"]): MetaAttachment => ({
    type,
    url: mediaUrl(context, context.randomHex(16)),
})

/** A picture somebody sent, kept so that its address serves its own bytes; the newest fifty only. */
export const keepPicture = (context: SimulationContext<MetaState>, picture: SimulationPicture): MetaAttachment => {
    const name = `${context.randomHex(16)}.${picture.type === "image/jpeg" ? "jpg" : "png"}`
    context.state.media = [...context.state.media, { name, ...picture }].slice(-KEPT)
    return { type: "image", url: `${context.origin}/_media/${name}` }
}

/** The picture of a media address: the one that was sent, else the sample with no brand. */
export const mediaFile = (request: SimulationRequest, context: SimulationContext<MetaState>): SimulationResponse => {
    const kept = context.state.media.find((one) => one.name === request.params.file) ?? SAMPLE_PICTURE
    return {
        status: 200,
        headers: { "content-type": kept.type, "x-content-type-options": "nosniff" },
        body: Buffer.from(kept.content, "base64"),
    }
}
