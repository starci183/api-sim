import type { BadgeTone } from "@starci/grammar/common"
import type {
    DeskData,
    DeskJob,
    DeskKind,
    DeskReader,
    DeskRow,
    DeskWords,
    MisaEntryRecord,
    MisaRequestRecord,
    SimulationActionBody,
} from "@/modules/types"
import { misaStateOf } from "@/modules/vendor-state"

const BOOKED = 1
const FAILED = 3

/** The word and colour of each status; the app's request waits until the accountant books or refuses it. */
const STATUS: Readonly<Record<number, readonly [string, BadgeTone]>> = {
    0: ["waiting", "warning"],
    1: ["booked", "success"],
    2: ["booking", "info"],
    3: ["failed", "danger"],
}

const runs = (id: string, label: string, action: string, body: SimulationActionBody): DeskJob => ({
    id,
    label,
    isDanger: false,
    run: { action, body },
    ask: null,
})

const asks = (id: string, label: string, actionId: string, values: Readonly<Record<string, string>>): DeskJob => ({
    id,
    label,
    isDanger: false,
    run: null,
    ask: { actionId: `misa.${actionId}`, values },
})

const statusOf = (request: MisaRequestRecord, words: DeskWords): Pick<DeskRow, "status" | "tone"> => {
    const [key, tone] = STATUS[request.status] ?? ["waiting", "warning"]
    return { status: words(`statuses.${key}`), tone }
}

const requestRow = (request: MisaRequestRecord, words: DeskWords): DeskRow => {
    const body = { orgRefid: request.id }
    const reason = { ...body, reason: words("reason") }
    const jobs = [
        runs("book", words("jobs.book"), "book", body),
        // MISA has no button for a booking that cannot be made: the column beside the window offers it
        { ...asks("fail", words("jobs.fail"), "fail-booking", reason), aside: words("accountant") },
    ]
    return {
        id: request.id,
        title: request.orgRefNo,
        detail: request.customerName,
        ...statusOf(request, words),
        facts: [],
        jobs: request.status === BOOKED ? [] : jobs,
        note: request.status === FAILED ? request.errorMessage : "",
    }
}

/** A voucher is a booked request; its row has an id of its own, since it stands on a second list. */
const voucherRow = (request: MisaRequestRecord, words: DeskWords): DeskRow => ({
    id: `v:${request.id}`,
    title: request.refNoFinance,
    detail: request.customerName,
    ...statusOf(request, words),
    facts: [],
    jobs: [{ ...runs("unbook", words("jobs.delete"), "unbook", { orgRefid: request.id }), isDanger: true }],
    note: "",
})

/** A customer or an item: it is edited in the form and removed after a question. */
const entryRow = (entry: MisaEntryRecord, words: DeskWords, kind: "customer" | "item"): DeskRow => {
    const key = kind === "customer" ? "customerId" : "itemId"
    const values = { [key]: entry.id, name: entry.name }
    const filled = kind === "customer" ? { ...values, phone: entry.phone } : { ...values, price: String(entry.price) }
    const removal = runs("remove", words("jobs.delete"), `remove-${kind}`, { [key]: entry.id })
    return {
        id: entry.id,
        title: entry.name,
        detail: entry.code,
        status: "",
        tone: "muted",
        facts: [],
        jobs: [asks("edit", words("jobs.edit"), `edit-${kind}`, filled), { ...removal, isDanger: true }],
        note: "",
    }
}

const kindOf = (id: string, words: DeskWords, rows: ReadonlyArray<DeskRow>): DeskKind => ({
    id,
    label: words(`kinds.${id}`),
    empty: words("ui.empty"),
    rows,
})

/** The accountant's books of MISA AMIS: the requests of the app, the vouchers, the customers and the items. */
export const readMisaDesk: DeskReader = (state, words): DeskData => {
    const data = misaStateOf(state)
    const booked = data?.requests.filter((request) => request.status === BOOKED) ?? []
    const ui: DeskWords = (key, values) => words(`ui.${key}`, values)
    const kinds: ReadonlyArray<DeskKind> = [
        kindOf("requests", words, data?.requests.map((each) => requestRow(each, words)) ?? []),
        kindOf(
            "vouchers",
            words,
            booked.map((each) => voucherRow(each, words)),
        ),
        kindOf("customers", words, data?.customers.map((each) => entryRow(each, words, "customer")) ?? []),
        kindOf("items", words, data?.items.map((each) => entryRow(each, words, "item")) ?? []),
    ]
    return {
        state: data ? { vendor: "misa", data, ui } : null,
        title: words("title"),
        organization: data?.companyName ?? "",
        address: words("address"),
        // the books open on the first list that holds something: while the app has sent no request that is the customers
        kinds: [...kinds].sort((first, second) => Number(second.rows.length > 0) - Number(first.rows.length > 0)),
    }
}
