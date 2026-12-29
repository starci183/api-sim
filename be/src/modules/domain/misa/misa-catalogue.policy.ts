import type { SimulationContext, SimulationRoute } from "@modules/platform/simulation-vendor"
import type { MisaEntry, MisaStore } from "./misa.contracts"
import { misaBadParam, misaOk } from "./misa-answer.policy"
import { MISA_CALLBACK_TYPES, MISA_PROCESSING_MS, sendCallback, type MisaResult } from "./misa-callback.policy"
import { misaGuid, misaTime } from "./misa-format.policy"
import { MISA_LIMITS, misaRoute } from "./misa-token.policy"
import { misaDictionarySchema, misaPageSchema, misaSaveDictionarySchema, type MisaRecord } from "./misa.schema"

/** The read `data_type` of every catalogue. */
const READ_TYPES: ReadonlySet<number> = new Set([1, 2, 3, 4, 5, 6, 8, 9, 10, 11, 14])

/** The read `data_type` a written `dictionary_type` lands in; object groups (2) have none. */
const READ_OF_WRITE: Readonly<Record<number, string>> = {
    1: "1",
    2: "group",
    3: "2",
    4: "14",
    5: "3",
    6: "4",
    7: "8",
    9: "9",
    13: "10",
}

/** The word the id, code and name fields of a catalogue begin with. Guess beyond objects and items. */
const PREFIX_OF: Readonly<Record<string, string>> = {
    "1": "account_object",
    "2": "inventory_item",
    "3": "stock",
    "4": "unit",
    "8": "bank_account",
    "9": "expense_item",
    "10": "project_work",
    "14": "inventory_item_category",
    group: "account_object_group",
}

/** The entries of a catalogue by its read `data_type`. */
export const catalogueOf = (state: MisaStore, type: string): ReadonlyArray<MisaEntry> => {
    if (type === "1") return state.objects
    if (type === "2") return state.items
    return state.others[type] ?? []
}

/** Writes a catalogue back. */
export const setCatalogue = (state: MisaStore, type: string, entries: Array<MisaEntry>): void => {
    if (type === "1") state.objects = entries
    else if (type === "2") state.items = entries
    else state.others[type] = entries
}

/** Adds an entry, or changes the one with its id. */
export const putEntry = (
    context: SimulationContext<MisaStore>,
    type: string,
    id: string,
    data: MisaRecord,
): MisaEntry => {
    const at = context.now().toISOString()
    const entries = [...catalogueOf(context.state, type)]
    const index = entries.findIndex((entry) => entry.id === id)
    const old = entries[index]
    const merged = { ...old?.data, ...data }
    const prefix = PREFIX_OF[type] ?? "id"
    const given = merged[`${prefix}_name`]
    const name = typeof given === "string" ? given : (old?.name ?? "")
    const entry: MisaEntry = { id, name, modifiedAt: at, data: merged }
    if (old) entries[index] = entry
    else entries.push(entry)
    setCatalogue(context.state, type, entries)
    return entry
}

/** Removes an entry and notes it for `get_dictionary_delete`; false when there is none. */
export const removeEntry = (context: SimulationContext<MisaStore>, type: string, id: string): boolean => {
    const entries = catalogueOf(context.state, type)
    const found = entries.find((entry) => entry.id === id)
    if (!found) return false
    setCatalogue(
        context.state,
        type,
        entries.filter((entry) => entry !== found),
    )
    context.state.deleted.push({
        syncdeleteddi_id: misaGuid("deleted", id, context.randomHex(8)),
        id,
        type: Number(type),
        branch_id: context.state.branchId,
        delete_date: misaTime(context.now().toISOString()),
        data: JSON.stringify(found.data),
    })
    return true
}

/** True for an instant at or after what the app last synced. */
const since = (time: string, last: string | null | undefined): boolean => !last || time >= last.replace(" ", "T")

const page = <T>(rows: ReadonlyArray<T>, skip: number, take: number): ReadonlyArray<T> => rows.slice(skip, skip + take)

/** What the switches of the screen do to one request. */
interface Fate {
    /** The processing fails. */
    readonly fail: boolean
    /** The callback is lost. */
    readonly lost: boolean
}

/** Processes what `save_dictionary` took, and calls the app back. */
const process = (
    context: SimulationContext<MisaStore>,
    orgCompanyCode: string,
    records: ReadonlyArray<MisaRecord>,
    { fail, lost }: Fate,
): void => {
    const results = records.map((entry): MisaResult => {
        const type = READ_OF_WRITE[Number(entry.dictionary_type)] ?? "group"
        const key = `${PREFIX_OF[type] ?? "id"}_id`
        const sent = entry[key]
        const id = typeof sent === "string" ? sent : misaGuid("entry", context.randomHex(16))
        const fields = Object.fromEntries(Object.entries(entry).filter(([field]) => field !== "dictionary_type"))
        if (!fail) putEntry(context, type, id, { ...fields, [key]: id })
        return {
            org_refid: id,
            success: !fail,
            error_code: fail ? "Exception" : null,
            error_message: fail ? "The entry could not be saved." : "",
            session_id: misaGuid("session", context.randomHex(16)),
            error_call_back_message: context.state.lastCallbackError,
        }
    })
    sendCallback(context, MISA_CALLBACK_TYPES.dictionary, orgCompanyCode, results, lost)
}

/** The catalogue calls: read, read the removed, and write. */
export const MISA_CATALOGUE_ROUTES: ReadonlyArray<SimulationRoute<MisaStore>> = [
    misaRoute("POST", "get_dictionary", misaDictionarySchema, MISA_LIMITS.heavy, (body, { state }) => {
        if (!READ_TYPES.has(body.data_type)) return misaBadParam("data_type is not a catalogue.")
        const rows = catalogueOf(state, String(body.data_type))
            .filter((entry) => since(misaTime(entry.modifiedAt), body.last_sync_time))
            .map((entry) => ({ ...entry.data, modified_date: misaTime(entry.modifiedAt) }))
        return misaOk(page(rows, body.skip, body.take))
    }),
    misaRoute("POST", "get_dictionary_delete", misaPageSchema, MISA_LIMITS.delete, (body, { state }) => {
        const rows = state.deleted.filter(
            (entry) =>
                (body.data_type === undefined || entry.type === body.data_type) &&
                since(entry.delete_date, body.last_sync_time),
        )
        return misaOk(page(rows, body.skip, body.take))
    }),
    misaRoute("POST", "save_dictionary", misaSaveDictionarySchema, MISA_LIMITS.heavy, (body, context) => {
        if (body.dictionary.some((entry) => READ_OF_WRITE[Number(entry.dictionary_type)] === undefined))
            return misaBadParam("dictionary_type is not a catalogue one can write.")
        const fate = { fail: context.state.failNext, lost: context.state.loseNext }
        context.state.failNext = false
        context.state.loseNext = false
        context.after(MISA_PROCESSING_MS, (later) => process(later, body.org_company_code, body.dictionary, fate))
        return misaOk("Request queued")
    }),
]
