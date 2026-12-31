import { PROFILE_FIELD_KINDS, SHOP_BANKS, toStoredPhone, type ProfileFieldName } from "@/modules/config"
import type {
    Shop,
    ShopBankAccountChange,
    SimulationSettingField,
    SimulationVendorView,
    VendorAccountField,
    WorkbenchChoice,
} from "@/modules/types"
import { isProfileFieldName } from "./account"
import { setupRowId, shownSettingFields, type SetupWords } from "./rows"

/** What the open editor changes. */
export type SetupTarget =
    | { readonly kind: "setting"; readonly field: SimulationSettingField }
    | { readonly kind: "webhook" }
    /** A part of the profile of the shop's account at the vendor. */
    | { readonly kind: "shown"; readonly field: ProfileFieldName }
    /** What the vendor calls that account by. */
    | { readonly kind: "field"; readonly field: VendorAccountField }
    | { readonly kind: "bank"; readonly id: string }

/** What a person has typed. */
export interface SetupValues {
    readonly value: string
    readonly number: string
    readonly holder: string
}

/** Nothing typed. */
export const NO_SETUP_VALUES: SetupValues = { value: "", number: "", holder: "" }

/** What a row's command edits, and what stands there now. */
export interface OpenedRow {
    readonly target: SetupTarget
    readonly values: SetupValues
}

/** What a row of the shop's account at the vendor edits, or nothing for another row. */
const accountTargetOfRow = (
    id: string,
    shop: Shop | undefined,
    view: SimulationVendorView | undefined,
): OpenedRow | null => {
    const [kind, name = ""] = id.split(":")
    const place = view === undefined ? undefined : shop?.places[view.id]
    if (place === undefined) return null
    if (kind === "shown" && isProfileFieldName(name)) {
        const value = PROFILE_FIELD_KINDS[name] === "picture" ? "" : String(place[name])
        return { target: { kind: "shown", field: name }, values: { ...NO_SETUP_VALUES, value } }
    }
    const field = view?.accountForm?.fields.find((each) => kind === "field" && each.key === name)
    if (field === undefined) return null
    // a secret is never read back: its editor starts empty
    const value = field.isSecret ? "" : (place.fields[name] ?? "")
    return { target: { kind: "field", field }, values: { ...NO_SETUP_VALUES, value } }
}

/** What a row's command edits, with what stands there now. */
export const targetOfRow = (
    id: string,
    shop: Shop | undefined,
    view: SimulationVendorView | undefined,
): OpenedRow | null => {
    if (id === setupRowId.webhook) {
        return { target: { kind: "webhook" }, values: { ...NO_SETUP_VALUES, value: view?.settings.webhookUrl ?? "" } }
    }
    const account = accountTargetOfRow(id, shop, view)
    if (account !== null) return account
    const [kind, key = ""] = id.split(":")
    if (kind === "bank") {
        const account = shop?.bankAccounts.find((each) => each.id === key)
        const values = {
            value: account?.bank ?? SHOP_BANKS[0] ?? "",
            number: account?.number ?? "",
            holder: account?.holder ?? "",
        }
        return { target: { kind: "bank", id: account?.id ?? "" }, values }
    }
    const field = view === undefined ? undefined : shownSettingFields(view).find((each) => each.key === key)
    if (field === undefined) return null
    const value = view?.settings.values[field.key] ?? ""
    return { target: { kind: "setting", field }, values: { ...NO_SETUP_VALUES, value } }
}

/** The bank accounts as a change of the whole list takes them, with one entry changed, added or left out. */
export const banksWith = (
    shop: Shop,
    id: string,
    entry: ShopBankAccountChange | null,
): ReadonlyArray<ShopBankAccountChange> => {
    const kept = shop.bankAccounts.map(({ id: held, bank, number, holder }) => ({ id: held, bank, number, holder }))
    if (id === "") return entry === null ? kept : [...kept, entry]
    return kept.flatMap((each) => {
        if (each.id !== id) return [each]
        return entry === null ? [] : [{ ...entry, id }]
    })
}

/** A typed profile value as the control API takes it. */
export const profileValueToSend = (field: ProfileFieldName, value: string): unknown => {
    if (field === "followers") return Number(value)
    if (field === "phone") return value === "" ? "" : toStoredPhone(value)
    return value.trim()
}

/** The heading of the dialog of one target; nothing where the value is changed on the page. */
export const titleOfTarget = (words: SetupWords, target: SetupTarget): string | null => {
    if (target.kind !== "bank") return null
    return words.t(target.id === "" ? "addAccount" : "editAccount")
}

/** The banks an account may be at. */
export const BANK_CHOICES: ReadonlyArray<WorkbenchChoice> = SHOP_BANKS.map((bank) => ({ id: bank, label: bank }))
