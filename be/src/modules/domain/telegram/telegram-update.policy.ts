import { isRecord } from "@modules/platform/primitives"
import type { TelegramContext } from "./telegram-method.contracts"

/** Telegram keeps an update for a day. */
const LIFETIME_MS = 24 * 3_600_000
const UPDATES_KEPT = 500
/** The kinds the bot only gets when it names them. */
const ON_REQUEST: ReadonlySet<string> = new Set(["chat_member", "message_reaction", "message_reaction_count"])

/** What became of an update. */
export interface TelegramPushed {
    /** The webhook that carries it. */
    readonly deliveryId: string | null
    /** Why none does: it waits for `getUpdates`, or the bot did not ask for this kind. */
    readonly skipped: "queued" | "filtered" | null
}

const isWanted = ({ state }: TelegramContext, kind: string): boolean => {
    const { allowedUpdates } = state.webhook
    return allowedUpdates === null || allowedUpdates.length === 0
        ? !ON_REQUEST.has(kind)
        : allowedUpdates.includes(kind)
}

/** Forgets what is older than a day. */
export const dropOldUpdates = (context: TelegramContext): void => {
    const oldest = context.now().getTime() - LIFETIME_MS
    context.state.updates = context.state.updates.filter(({ at }) => Date.parse(at) > oldest)
}

/** Hands every update that no webhook carries yet to the webhook; without an address they wait. */
export const sendWaiting = (context: TelegramContext): void => {
    for (const update of context.state.updates)
        update.deliveryId ??= context.emit({ type: update.kind, payload: update.payload })
}

/** Takes the updates back from a webhook that is no longer the way to go. */
export const recallUpdates = (context: TelegramContext): void => {
    for (const update of context.state.updates) update.deliveryId = null
}

/** Makes an update for the bot: `body` is the value of the field named `kind`. */
export const pushUpdate = (context: TelegramContext, kind: string, body: unknown): TelegramPushed => {
    if (!isWanted(context, kind)) return { deliveryId: null, skipped: "filtered" }
    dropOldUpdates(context)
    const { state } = context
    const id = state.nextUpdateId
    state.nextUpdateId += 1
    const update = {
        id,
        kind,
        at: context.now().toISOString(),
        payload: { update_id: id, [kind]: body },
        deliveryId: null,
    }
    state.updates = [...state.updates, update].slice(-UPDATES_KEPT)
    if (context.settings.webhookUrl === "") {
        context.wake()
        return { deliveryId: null, skipped: "queued" }
    }
    sendWaiting(context)
    const { deliveryId } = state.updates.at(-1) ?? update
    return { deliveryId, skipped: null }
}

/** Forgets the update a webhook carried. */
export const settleUpdate = ({ state }: TelegramContext, payload: unknown): void => {
    const id = isRecord(payload) ? payload.update_id : undefined
    state.updates = state.updates.filter((update) => update.id !== id)
}
