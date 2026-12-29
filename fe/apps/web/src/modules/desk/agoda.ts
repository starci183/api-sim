import { shopPictureUrl } from "@/modules/config"
import type {
    AgodaStateBooking,
    AgodaStateData,
    AgodaStateThread,
    AgodaView,
    AgodaViewBooking,
    AgodaViewHome,
    AgodaViewRecord,
    AgodaViewThread,
    AgodaViewThreadRow,
    DeskData,
    DeskJob,
    DeskReader,
    DeskRow,
    DeskWords,
} from "@/modules/types"
import { agodaStateOf } from "@/modules/vendor-state"
import type { BadgeTone } from "@starci/grammar/common"

const DAY_MS = 86_400_000

/** The words Agoda's app shows for a booking's status, and their colour. */
const STATUS: Readonly<Record<string, readonly [string, BadgeTone]>> = {
    ConfirmBooking: ["confirmed", "success"],
    AmendBooking: ["amended", "warning"],
    CancelBooking: ["cancelled", "danger"],
}

const FILTERS = ["rooms", "ratePlans", "channels", "payments"] as const
const OFF = [
    ["reviews", "star"],
    ["performance", "chart"],
    ["rates", "rates"],
    ["property", "building"],
    ["finance", "wallet"],
    ["resources", "book"],
    ["settings", "gear"],
] as const
const LINKS = [
    ["view", "eye"],
    ["change", "swap"],
] as const
const FILTER_ICONS = {
    rooms: "bed",
    ratePlans: "tag",
    channels: "channel",
    payments: "card",
} as const
/** What the guest may write without typing it in the hotel's app. */
const QUESTIONS = ["early", "late"] as const

/** The app writes its dates and figures in English whatever the reader's language, as the real one does. */
const monthOf = (date: Date, words: DeskWords): string => words(`month.${date.getMonth()}`)
const dayMonth = (date: Date, words: DeskWords): string => `${date.getDate()} ${monthOf(date, words)}`
const dayOf = (day: string, words: DeskWords): string => {
    const date = new Date(`${day}T12:00:00`)
    return `${dayMonth(date, words)} ${date.getFullYear()}`
}
const clockOf = (at: string): string => {
    const date = new Date(at)
    const hours = date.getHours()
    const minutes = String(date.getMinutes()).padStart(2, "0")
    return `${hours % 12 === 0 ? 12 : hours % 12}:${minutes} ${hours < 12 ? "AM" : "PM"}`
}
const whenOf = (at: string, words: DeskWords): string => `${dayMonth(new Date(at), words)}, ${clockOf(at)}`
const stayOf = (booking: AgodaStateBooking, words: DeskWords): string =>
    `${dayOf(booking.arrival, words)} - ${dayOf(booking.departure, words)}`
const moneyOf = (amount: number): string => {
    const cents = Math.round(amount * 100)
    return `${Math.floor(cents / 100)}.${String(cents % 100).padStart(2, "0")}`
}
const nightsOf = (booking: AgodaStateBooking): number =>
    Math.round((Date.parse(booking.departure) - Date.parse(booking.arrival)) / DAY_MS)
const statusOf = (booking: AgodaStateBooking): readonly [string, BadgeTone] =>
    STATUS[booking.status] ?? ["confirmed", "success"]
const lastAt = (thread: AgodaStateThread): string => thread.messages.at(-1)?.at ?? ""

/** The first letters of the first and the last word of a name. */
const initialsOf = (name: string): string => {
    const parts = name.split(" ").filter((part) => part !== "")
    return [parts[0], parts.length > 1 ? parts.at(-1) : undefined].map((part) => part?.charAt(0) ?? "").join("")
}

const pair = (id: string, label: string, value = "") => ({ id, label, value })
const entry = <T extends string>(id: string, label: string, value: T) => ({ id, label, value })

/** The reservations and their threads that the screens are made from. */
interface AgodaHeld {
    readonly data: AgodaStateData
    readonly threads: ReadonlyArray<AgodaStateThread>
    readonly words: DeskWords
}

const guestOf = ({ data }: AgodaHeld, bookingId: string): string =>
    data.bookings.find((each) => each.id === bookingId)?.guestName ?? bookingId

const homeOf = ({ data, threads, words }: AgodaHeld): AgodaViewHome => {
    const sold = data.bookings.filter((each) => each.status !== "CancelBooking")
    const nights = sold.reduce((sum, each) => sum + nightsOf(each), 0)
    const revenue = sold.reduce((sum, each) => sum + nightsOf(each) * each.nightly, 0)
    const currency = data.bookings[0]?.currency ?? "USD"
    const today = new Date().toISOString().slice(0, 10)
    const figure = (id: string, value: string) => pair(id, words(`home.${id}`, { currency }), value)
    const count = (id: string, value: number) => pair(id, words(`home.${id}`), String(value))
    return {
        hello: words("home.hello"),
        sales: words("home.sales"),
        period: words("home.period"),
        figures: [
            figure("bookings", String(sold.length)),
            figure("nights", String(nights)),
            figure("rate", moneyOf(nights === 0 ? 0 : revenue / nights)),
            figure("revenue", moneyOf(revenue)),
        ],
        reservations: words("kinds.bookings"),
        counts: [
            count("checkIns", sold.filter((each) => each.arrival === today).length),
            count("checkOuts", sold.filter((each) => each.departure === today).length),
            count("cancelled", data.bookings.length - sold.length),
        ],
        messages: words("kinds.messages"),
        unread: words("home.unread", { count: threads.filter((each) => each.unread.property > 0).length }),
    }
}

const listedOf = (booking: AgodaStateBooking, { threads, words }: AgodaHeld): AgodaViewBooking => {
    const [status, tone] = statusOf(booking)
    return {
        id: booking.id,
        status: words(`status.${status}`),
        tone,
        guest: booking.guestName,
        threadId: threads.find((each) => each.bookingId === booking.id)?.id ?? "",
        details: words("booking.details"),
        find: {
            text: `${booking.guestName} ${booking.id}`.toLowerCase(),
            arrival: booking.arrival,
            status,
        },
        lines: [
            pair("number", words("booking.number", { number: booking.id })),
            pair("stay", `${stayOf(booking, words)} · ${words("booking.nights", { count: nightsOf(booking) })}`),
            pair("room", words("booking.room")),
            pair("adults", words("booking.adults", { count: booking.adults })),
            pair("payment", words("booking.collect")),
        ],
    }
}

const recordOf = (booking: AgodaStateBooking, { threads, words }: AgodaHeld): AgodaViewRecord => {
    const [status, tone] = statusOf(booking)
    const nights = nightsOf(booking)
    const field = (id: string, value: string) => pair(id, words(`booking.fields.${id}`), value)
    const group = (id: string, pairs: ReadonlyArray<ReturnType<typeof pair>>) => ({
        id,
        title: words(`booking.${id}`),
        pairs,
    })
    return {
        id: booking.id,
        status: words(`status.${status}`),
        tone,
        guest: booking.guestName,
        number: words("booking.number", { number: booking.id }),
        threadId: threads.find((each) => each.bookingId === booking.id)?.id ?? "",
        groups: [
            group("bookingInfo", [
                field("guest", booking.guestName),
                field("from", dayOf(booking.arrival, words)),
                field("to", dayOf(booking.departure, words)),
                field("bookedAt", whenOf(booking.createdAt, words)),
            ]),
            group("stayInfo", [field("nights", String(nights)), field("adults", String(booking.adults))]),
            group("priceInfo", [
                field("roomType", words("booking.room")),
                field("total", `${booking.currency} ${moneyOf(booking.nightly * nights)}`),
                field("payment", words("booking.collect")),
            ]),
        ],
    }
}

const threadRowOf = (thread: AgodaStateThread, held: AgodaHeld): AgodaViewThreadRow => {
    const booking = held.data.bookings.find((each) => each.id === thread.bookingId)
    const last = thread.messages.at(-1)
    const name = guestOf(held, thread.bookingId)
    const content = last?.content ?? ""
    return {
        id: thread.id,
        initials: initialsOf(name),
        name,
        when: whenOf(lastAt(thread), held.words),
        preview: last?.sender === "property" ? held.words("you", { text: content }) : content,
        stay: booking === undefined ? "" : stayOf(booking, held.words),
        isUnread: thread.unread.property > 0,
    }
}

const threadOf = (thread: AgodaStateThread, held: AgodaHeld): AgodaViewThread => {
    const booking = held.data.bookings.find((each) => each.id === thread.bookingId)
    return {
        id: thread.id,
        bookingId: thread.bookingId,
        name: guestOf(held, thread.bookingId),
        sub: booking === undefined ? "" : `${stayOf(booking, held.words)} · ${booking.id}`,
        turns: thread.messages.map((message) => ({
            id: message.id,
            sender: message.sender,
            author: message.sender === "property" ? held.data.propertyName : "",
            text: message.sender === "agoda" ? held.words("agoda", { text: message.content }) : message.content,
            time: clockOf(message.at),
        })),
    }
}

const fixedOf = ({ data, threads, words }: AgodaHeld) => ({
    bar: {
        name: data.propertyName,
        photo: data.propertyLogo === null ? null : shopPictureUrl(data.propertyLogo),
        menu: words("menu.title"),
        back: words("back"),
        notHere: words("notHere"),
        initials: initialsOf(data.propertyName),
        tabs: {
            home: words("tabs.home"),
            calendar: words("tabs.calendar"),
            bookings: words("kinds.bookings"),
            messages: words("tabs.messages"),
            menu: words("tabs.menu"),
        },
        unread: threads.filter((each) => each.unread.property > 0).length,
    },
    search: {
        title: words("kinds.bookings"),
        field: words("search.field"),
        dates: words("search.dates"),
        button: words("search.button"),
        days: [
            pair("", ""),
            ...[...new Set(data.bookings.map((each) => each.arrival))]
                .toSorted((left, right) => left.localeCompare(right))
                .map((day) => pair(day, dayOf(day, words))),
        ],
        statuses: [
            pair("", words("search.statuses")),
            ...Object.values(STATUS).map(([id]) => pair(id, words(`status.${id}`))),
        ],
        filters: FILTERS.map((id) => entry(id, words(`search.${id}`), FILTER_ICONS[id])),
    },
    recordWords: {
        title: words("booking.title"),
        contact: words("booking.contact"),
        pending: words("booking.pending"),
        acknowledged: words("booking.acknowledged"),
        sheetTitle: words("acknowledge.title"),
        sheetAsk: words("acknowledge.ask"),
        sheetField: words("acknowledge.field"),
        sheetClose: words("acknowledge.close"),
        sheetApply: words("acknowledge.apply"),
    },
    messagesTitle: words("kinds.messages"),
    composer: { field: words("composer.field"), send: words("composer.send") },
    menu: {
        title: words("menu.title"),
        active: words("menu.active"),
        number: words("booking.number", { number: data.propertyId }),
        address: data.propertyAddress,
        manage: words("menu.manage"),
        account: words("menu.account", { name: data.propertyName }),
        links: LINKS.map(([id, icon]) => entry(id, words(`menu.${id}`), icon)),
        off: OFF.map(([id, icon]) => entry(id, words(`menu.${id}`), icon)),
    },
})

const viewOf = (held: AgodaHeld): AgodaView => ({
    ...fixedOf(held),
    home: homeOf(held),
    bookings: held.data.bookings.map((booking) => listedOf(booking, held)),
    records: held.data.bookings.map((booking) => recordOf(booking, held)),
    threadRows: held.threads.filter((each) => each.messages.length > 0).map((thread) => threadRowOf(thread, held)),
    threads: held.threads.map((thread) => threadOf(thread, held)),
})

const acknowledgeJob = (booking: AgodaStateBooking, words: DeskWords): ReadonlyArray<DeskJob> =>
    booking.acknowledge === 1
        ? []
        : [
              {
                  id: "acknowledge",
                  label: words("jobs.acknowledge"),
                  isDanger: false,
                  run: { action: "acknowledge", body: { bookingId: booking.id } },
                  ask: null,
              },
          ]

/** A job of the guest: the column beside the phone lists it for the open record. */
const guestJob = (
    id: string,
    action: string,
    body: NonNullable<DeskJob["run"]>["body"],
    words: DeskWords,
): DeskJob => ({
    id,
    aside: words("guest.who"),
    label: words(`guest.${id}`),
    isDanger: false,
    run: { action, body },
    ask: null,
})

const writeJobs = (bookingId: string, words: DeskWords): ReadonlyArray<DeskJob> =>
    QUESTIONS.map((id) => guestJob(id, "messages", { bookingId, text: words(`guest.text.${id}`) }, words))

const stayJobs = (booking: AgodaStateBooking, words: DeskWords): ReadonlyArray<DeskJob> => {
    if (booking.status === "CancelBooking") return []
    const bookingId = booking.id
    return [
        guestJob("change", "change", { bookingId, nights: nightsOf(booking) + 1 }, words),
        guestJob("cancel", "cancel", { bookingId }, words),
    ]
}

const rowOf = (id: string, title: string, jobs: ReadonlyArray<DeskJob> = []): DeskRow => ({
    id,
    title,
    detail: "",
    status: "",
    tone: "muted",
    facts: [],
    jobs,
    note: "",
})

/** The front desk of a hotel on Agoda: its bookings and its guests' messages. */
export const readAgodaDesk: DeskReader = (state, words): DeskData => {
    const data = agodaStateOf(state)
    // a thread nobody has written in yet is not listed, and still opens from its booking
    const threads = (data?.conversations ?? []).toSorted((left, right) => lastAt(right).localeCompare(lastAt(left)))
    const held = data === undefined ? undefined : { data, threads, words }
    return {
        state: held === undefined ? null : { vendor: "agoda", data: viewOf(held) },
        title: words("title"),
        organization: data ? `${data.propertyName} · ${data.propertyId}` : "",
        address: "",
        kinds: [
            {
                id: "bookings",
                label: words("kinds.bookings"),
                empty: words("empty.bookings"),
                rows: (data?.bookings ?? []).map((booking) =>
                    rowOf(booking.id, booking.guestName, [
                        ...acknowledgeJob(booking, words),
                        ...writeJobs(booking.id, words),
                        ...stayJobs(booking, words),
                    ]),
                ),
            },
            {
                id: "messages",
                label: words("kinds.messages"),
                empty: words("empty.messages"),
                rows: threads.map((thread) =>
                    rowOf(
                        thread.id,
                        data === undefined ? "" : guestOf({ data, threads, words }, thread.bookingId),
                        writeJobs(thread.bookingId, words),
                    ),
                ),
            },
        ],
    }
}
