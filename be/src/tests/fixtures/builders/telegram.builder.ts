import { TELEGRAM_VENDOR, type TelegramContext } from "@modules/domain/telegram"
import { isRecord } from "@modules/platform/primitives"
import { sampleOpening } from "./simulation.builder"
import type { HarnessAnswer, SimulationHarness } from "./simulation-harness.builder"

/** The sample group of the Telegram simulator. */
export const TELEGRAM_GROUP = "-4200000001"

/** The bot of a running Telegram simulator, as an app calls it. */
export interface TelegramBot {
    /** Calls a method with a JSON body and answers the whole answer. */
    call(method: string, body?: Readonly<Record<string, unknown>>): Promise<HarnessAnswer>
    /** The path of a method, with the token in it. */
    path(method: string): string
    /** Answers once a long poll of the app is open. */
    listening(): Promise<void>
}

/** The value at a path of keys and places inside data a spec reads, or undefined. */
export const valueAt = (value: unknown, ...path: ReadonlyArray<string | number>): unknown =>
    path.reduce<unknown>((inner, key) => {
        if (Array.isArray(inner)) return inner.at(Number(key))
        return isRecord(inner) ? inner[key] : undefined
    }, value)

/** The data of the one sample bot. */
export const sampleBot = (sim: SimulationHarness): unknown => valueAt(sim.state, "bots", 0)

/** The id of the private chat of the sample person, as the Bot API writes it. */
export const sampleChatId = (sim: SimulationHarness): number => Number(valueAt(sampleBot(sim), "chats", 0, "id"))

/** The bot whose token the simulator generated. */
export const telegramBot = (sim: SimulationHarness): TelegramBot => {
    const path = (method: string): string => `/bot${sim.settings.values.botToken ?? ""}/${method}`
    const listening = async (): Promise<void> => {
        if (typeof valueAt(sampleBot(sim), "pollId") === "string") return
        await new Promise((resolve) => {
            setImmediate(resolve)
        })
        await listening()
    }
    return { path, listening, call: (method, body = {}) => sim.call("POST", path(method), { json: body }) }
}

/** The time a context of `telegramContext` stands at. */
const NOW = "2026-01-15T03:00:00.000Z"

/** The token of the sample bot with an invented key, too short for a real one. */
const tokenOf = (key: string): string => `7000000001:${key}`

/** The three sample people. */
const PEOPLE: TelegramContext["profiles"] = ["an", "binh", "chi"].map((name, index) => ({
    id: `p-${name}`,
    name: `Person ${name}`,
    email: `${name}@example.test`,
    phone: `8490000000${index}`,
    color: "teal",
}))

/** The first of some things that are there. */
export const firstOf = <Item>(items: ReadonlyArray<Item>): Item => items.reduce((kept) => kept)

/** The private chat and the group of the sample data. */
export interface SampleChats {
    readonly chat: TelegramContext["state"]["chats"][number]
    readonly group: TelegramContext["state"]["chats"][number]
}

/** The two chats of a context that still holds the sample data. */
export const sampleChats = ({ state }: TelegramContext): SampleChats => ({
    chat: firstOf(state.chats),
    group: firstOf(state.chats.slice(1)),
})

/** What the methods of a bot work with, over the sample data and without an engine; a webhook is set when `webhookUrl` is. */
export const telegramContext = (overrides: Partial<TelegramContext> = {}): TelegramContext => {
    const opening = sampleOpening()
    const state = firstOf(TELEGRAM_VENDOR.seed(new Date(NOW), opening).bots)
    const numbers = new Map<string, number>()
    const { shop } = opening
    const telegram = { ...shop.accounts.telegram, name: "Sample", handle: "sample_bot" }
    return {
        connection: shop.id,
        shop: { ...shop, accounts: { ...shop.accounts, telegram } },
        place: null,
        state,
        settings: {
            webhookUrl: "",
            values: { botToken: tokenOf("short"), privacyMode: "true" },
        },
        profiles: PEOPLE,
        now: () => new Date(NOW),
        realNow: () => new Date(NOW),
        randomHex: (length) => "a".repeat(length),
        nextNumber: (sequence, first) => {
            const next = (numbers.get(sequence) ?? first) + 1
            numbers.set(sequence, next)
            return next
        },
        emit: () => "dlv_1",
        pointWebhook: () => Promise.resolve(null),
        checkWebhookUrl: () => Promise.resolve(null),
        dropRetries: () => undefined,
        recordCall: () => undefined,
        waitFor: () => new Promise(() => undefined),
        wake: () => undefined,
        probe: () => Promise.resolve(null),
        screenUrl: (path) => `http://127.0.0.1:4900${path}`,
        origin: "http://127.0.0.1:4916",
        pictureUrl: (id) => `http://127.0.0.1:4916/_pictures/${id}`,
        pictureBytes: () => Promise.resolve(null),
        ...overrides,
    }
}

/** The context of the whole vendor over some bots, the sample one when none is given. */
export const simulationVendorContext = (
    bots: ReadonlyArray<TelegramContext["state"]> = [telegramContext().state],
): Parameters<(typeof TELEGRAM_VENDOR)["actions"][number]["run"]>[1] => ({
    ...telegramContext(),
    state: { bots },
    after: () => undefined,
    waitFor: () => new Promise(() => undefined),
})
