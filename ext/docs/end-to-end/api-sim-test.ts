/**
 * What an end-to-end test of your own app needs from api-sim, in one file without imports: copy it into your tests.
 * It opens a shop of the test's own, acts as the people around the shop, reads what your app changed at each vendor,
 * waits until that holds and removes the shop again. The guide page "Use it in an end-to-end test" shows it in use.
 */

/** Where api-sim answers and the access key of an account, both from the environment of the test run. */
export interface SimAccess {
    /** The API address, such as `http://127.0.0.1:4901`. */
    readonly url: string
    /** An access key made on the page "Connect AI"; it starts with `apisim_`. */
    readonly key: string
}

/** A message your app sent to somebody. */
export interface SentMessage {
    /** The person, chat, booking or phone number it went to, as the vendor names it. */
    readonly to: string
    /** Its text. */
    readonly text: string
}

/** A booking as the vendor holds it. */
export interface HeldBooking {
    /** The booking number at the vendor. */
    readonly id: string
    /** The vendor's own word for its state. */
    readonly status: string
    /** True once your app told the vendor it has the booking. */
    readonly acknowledged: boolean
    /** The hotel's confirmation number; empty while none was sent. */
    readonly confirmationNo: string
}

/** A voucher request your app sent to the accounting books. */
export interface VoucherRequest {
    /** The number your app gave it. */
    readonly number: string
    /** The voucher type. */
    readonly type: number
    /** The total amount. */
    readonly amount: number
    /** 0 not booked, 1 booked, 2 booking, 3 failed. */
    readonly status: number
}

/** A sales lead. */
export interface Lead {
    /** What it is about. */
    readonly subject: string
    /** The phone number it holds; empty when none. */
    readonly phone: string
}

/** A bank transfer. */
export interface Transfer {
    /** The amount that came in. */
    readonly amount: number
    /** The text of the transfer. */
    readonly content: string
}

/** What one vendor of one shop holds that a test asserts on; a list the vendor has no such thing for is empty. */
export interface Outcomes {
    /** Messages the shop sent. */
    readonly messages: ReadonlyArray<SentMessage>
    /** Comments the shop wrote, as answers or under a post. */
    readonly replies: ReadonlyArray<SentMessage>
    /** Posts your app made. */
    readonly posts: ReadonlyArray<string>
    /** Bookings. */
    readonly bookings: ReadonlyArray<HeldBooking>
    /** Voucher requests. */
    readonly vouchers: ReadonlyArray<VoucherRequest>
    /** Sales leads. */
    readonly leads: ReadonlyArray<Lead>
    /** Money that came into the bank accounts. */
    readonly transfers: ReadonlyArray<Transfer>
}

/** A shop of one test: its own keys, data and webhook address at every vendor. */
export interface SimShop {
    /** The shop id, for calls this file does not make. */
    readonly id: string
    /** The keys and settings of the shop at a vendor, and the address that vendor answers on. */
    connection(vendor: string): Promise<{ origin: string; settings: Record<string, string> }>
    /** Points the vendor's webhook of this shop at your app. */
    webhook(vendor: string, url: string): Promise<void>
    /** Does what a person does at the vendor, such as a customer's message; answers the action's result. */
    act(vendor: string, action: string, input: object): Promise<unknown>
    /** All the vendor holds of the shop, in its own shape: for what the readings leave out, such as an id to answer to. */
    data(vendor: string): Promise<unknown>
    /** What the vendor holds now. */
    read(vendor: string): Promise<Outcomes>
    /** Waits until `holds` is true of the vendor, at most `seconds`; fails with what was there instead. */
    until(vendor: string, holds: (now: Outcomes) => boolean, seconds?: number): Promise<Outcomes>
    /** Removes the shop with its data and keys. */
    close(): Promise<void>
}

type Row = Record<string, unknown>

const rows = (value: unknown): Array<Row> => (Array.isArray(value) ? (value as Array<Row>) : [])
const text = (value: unknown): string => (typeof value === "string" || typeof value === "number" ? String(value) : "")
const textOfContent = (value: unknown): string =>
    typeof value === "object" && value !== null ? text((value as Row).text) || JSON.stringify(value) : text(value)

/** The messages of the conversations in `list` that the shop's side wrote. */
const sent = (list: unknown, to: string, ours: (message: Row) => boolean, body: string): Array<SentMessage> =>
    rows(list).flatMap((chat) =>
        rows(chat.messages)
            .filter(ours)
            .map((message) => ({ to: text(chat[to]), text: textOfContent(message[body]) })),
    )

const booking = (row: Row, id: string, acknowledged: boolean, confirmationNo: string): HeldBooking => ({
    id: text(row[id]),
    status: text(row.status),
    acknowledged,
    confirmationNo: text(row[confirmationNo]),
})

const NOTHING: Outcomes = {
    messages: [],
    replies: [],
    posts: [],
    bookings: [],
    vouchers: [],
    leads: [],
    transfers: [],
}

/** The named fields of each vendor's data; a vendor that is not here has no reading yet. */
const READINGS: Readonly<Record<string, (data: Row) => Partial<Outcomes>>> = {
    zalo: (data) => ({
        messages: [
            ...sent(data.conversations, "profileId", (message) => message.from === "oa", "text"),
            ...rows(data.templateMessages).map((row) => ({ to: text(row.phone), text: text(row.text) })),
        ],
    }),
    meta: (data) => ({
        messages: sent(data.conversations, "profileId", (message) => message.from === "page", "text"),
        replies: rows(data.posts).flatMap((post) =>
            rows(post.comments)
                .filter((comment) => comment.profileId === null)
                .map((comment) => ({ to: text(comment.parentId ?? post.id), text: text(comment.message) })),
        ),
        posts: rows(data.posts)
            .filter((post) => post.madeByApp === true)
            .map((post) => text(post.message)),
    }),
    sepay: (data) => ({
        transfers: rows(data.transactions)
            .filter((row) => Number(row.amountIn) > 0)
            .map((row) => ({ amount: Number(row.amountIn), content: text(row.content) })),
    }),
    misa: (data) => ({
        vouchers: rows(data.requests).map((row) => ({
            number: text(row.orgRefNo),
            type: Number(row.voucherType),
            amount: Number((row.voucher as Row | undefined)?.total_amount ?? 0),
            status: Number(row.status),
        })),
    }),
    dynamics365: (data) => ({
        leads: rows((data.tables as Row | undefined)?.lead).map((row) => {
            const columns = (row.columns ?? {}) as Row
            return { subject: text(columns.subject), phone: text(columns.mobilephone ?? columns.telephone1) }
        }),
    }),
    booking: (data) => ({
        bookings: rows(data.reservations).map((row) => booking(row, "id", row.ackPending === null, "")),
        messages: sent(data.conversations, "reservationId", (message) => message.from === "property", "text"),
    }),
    agoda: (data) => ({
        bookings: rows(data.bookings).map((row) => booking(row, "id", row.acknowledge === 1, "")),
        messages: sent(data.conversations, "bookingId", (message) => message.sender === "property", "content"),
    }),
    trip: (data) => ({
        bookings: rows(data.bookings).map((row) =>
            booking(row, "tripReservationId", text(row.hotelConfirmationNo) !== "", "hotelConfirmationNo"),
        ),
        messages: sent(data.chats, "reservationId", (message) => message.from === "HotelCustomerService", "content"),
    }),
    traveloka: (data) => ({
        bookings: rows(data.bookings).map((row) => booking(row, "id", row.accepted === true, "providerRef")),
    }),
    expedia: (data) => ({
        bookings: rows(data.reservations).map((row) =>
            booking(row, "id", text(row.confirmationCode) !== "", "confirmationCode"),
        ),
        messages: sent(data.threads, "reservationId", (message) => message.fromRole === "SUPPLIER", "body"),
    }),
}

/** One call of the control API with the access key; a refusal fails with what api-sim said. */
export const simCaller =
    ({ url, key }: SimAccess) =>
    async (method: string, path: string, body?: object): Promise<Row> => {
        const answer = await fetch(`${url}${path}`, {
            method,
            headers: { authorization: `Bearer ${key}`, "content-type": "application/json" },
            ...(body === undefined ? {} : { body: JSON.stringify(body) }),
        })
        const said = await answer.text()
        if (!answer.ok) throw new Error(`${method} ${path} answered ${answer.status}: ${said}`)
        return (said === "" ? {} : JSON.parse(said)) as Row
    }

/** Reads again at every frame of the shop's live stream, the heartbeats too, until `holds` or the time is up. */
const waitFor = async (
    { url, key }: SimAccess,
    shop: string,
    read: () => Promise<Outcomes>,
    holds: (now: Outcomes) => boolean,
    seconds: number,
): Promise<Outcomes> => {
    const over = new AbortController()
    const timer = setTimeout(() => over.abort(), seconds * 1000)
    let last: Outcomes = NOTHING
    try {
        // opened before the first read, so that nothing changes between the two unseen
        const stream = await fetch(`${url}/_sim/stream?only=${encodeURIComponent(shop)}`, {
            headers: { authorization: `Bearer ${key}`, accept: "text/event-stream" },
            signal: over.signal,
        })
        if (!stream.ok || stream.body === null) throw new Error(`The live stream answered ${stream.status}.`)
        const frames = stream.body.getReader()
        for (;;) {
            last = await read()
            if (holds(last)) return last
            if ((await frames.read()).done) throw new Error("The live stream ended.")
        }
    } catch (error) {
        if (!over.signal.aborted) throw error
        throw new Error(`Not true after ${seconds} s. The vendor holds: ${JSON.stringify(last)}`)
    } finally {
        clearTimeout(timer)
        over.abort()
    }
}

/**
 * A new shop for one test; `close` it when the test ends. api-sim holds at most 10 shops at once. `places` sets what
 * your app knows the shop by, such as `{ meta: { fields: { pageId: "555000111222333" } } }`.
 */
export const openSimShop = async (access: SimAccess, name: string, places?: object): Promise<SimShop> => {
    const call = simCaller(access)
    const id = text((await call("POST", "/_sim/shops", { name, ...(places === undefined ? {} : { places }) })).id)
    const view = (vendor: string): Promise<Row> => call("GET", `/_sim/state/${vendor}?shop=${id}`)
    const read = async (vendor: string): Promise<Outcomes> => {
        const reading = READINGS[vendor]
        if (reading === undefined) throw new Error(`No reading for ${vendor}; read GET /_sim/state/${vendor}.`)
        return { ...NOTHING, ...reading((await view(vendor)).state as Row) }
    }
    return {
        id,
        connection: async (vendor) => {
            const { origin, settings } = await view(vendor)
            return { origin: text(origin), settings: (settings as { values: Record<string, string> }).values }
        },
        webhook: async (vendor, url) => {
            await call("PUT", `/_sim/app/${vendor}?shop=${id}`, { webhookUrl: url })
        },
        act: async (vendor, action, input) =>
            (await call("POST", `/_sim/${vendor}/${action}?shop=${id}`, input)).result,
        data: async (vendor) => (await view(vendor)).state,
        read,
        until: (vendor, holds, seconds = 10) => waitFor(access, id, () => read(vendor), holds, seconds),
        close: async () => {
            await call("DELETE", `/_sim/shops/${id}`)
        },
    }
}
