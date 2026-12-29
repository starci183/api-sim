import { PROFILE_FIELD_KINDS, SHOP_BANKS, toStoredPhone, type ProfileFieldName, type ShopPlace } from "@/modules/config"
import type {
    SetupEditorKind,
    Shop,
    ShopBankAccountChange,
    SimulationSettingField,
    SimulationVendorView,
    WorkbenchChoice,
} from "@/modules/types"
import { setupRowId, shownFields, type SetupWords } from "./rows"

/** What the open editor changes. */
export type SetupTarget =
    | { readonly kind: "profile"; readonly place: ShopPlace; readonly field: ProfileFieldName }
    | { readonly kind: "setting"; readonly field: SimulationSettingField }
    | { readonly kind: "webhook" }
    | { readonly kind: "bank"; readonly id: string }

/** What a person has typed. */
export interface SetupValues {
    readonly value: string
    readonly number: string
    readonly holder: string
}

/** Nothing typed. */
export const NO_SETUP_VALUES: SetupValues = { value: "", number: "", holder: "" }

const PLACES: ReadonlyArray<ShopPlace> = ["facebook", "zalo", "tiktok", "google", "telegram"]

const isProfileField = (name: string): name is ProfileFieldName => Object.hasOwn(PROFILE_FIELD_KINDS, name)

/** The place and field a profile row names. */
export interface ProfileRow {
    readonly place: ShopPlace
    readonly field: ProfileFieldName
}

/** The place and field a profile row's id names, or nothing. */
export const profileOfRow = (id: string): ProfileRow | null => {
    const [kind, first = "", second = ""] = id.split(":")
    const place = PLACES.find((each) => each === first)
    return kind === "profile" && place !== undefined && isProfileField(second) ? { place, field: second } : null
}

/** What a row's command edits, and what stands there now. */
export interface OpenedRow {
    readonly target: SetupTarget
    readonly values: SetupValues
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
    const profile = profileOfRow(id)
    if (profile !== null) {
        const account = shop?.accounts[profile.place]
        const isPicture = PROFILE_FIELD_KINDS[profile.field] === "picture"
        const value = account === undefined || isPicture ? "" : String(account[profile.field])
        return { target: { kind: "profile", ...profile }, values: { ...NO_SETUP_VALUES, value } }
    }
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
    const field = view === undefined ? undefined : shownFields(view).find((each) => each.key === key)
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

/** The heading of an editor. */
export interface EditorHead {
    readonly title: string
    readonly hint: string
    readonly kind: SetupEditorKind
}

/** The heading, the hint and the kind of the editor of one target. */
export const titleOfTarget = (words: SetupWords, target: SetupTarget): EditorHead => {
    if (target.kind === "webhook") return { title: words.t("webhook"), hint: words.t("webhookHint"), kind: "text" }
    if (target.kind === "bank") {
        return { title: words.t(target.id === "" ? "addAccount" : "editAccount"), hint: "", kind: "bank" }
    }
    if (target.kind === "setting") {
        const { field } = target
        const kind = field.kind === "secret" || field.kind === "choice" ? field.kind : "text"
        return { title: words.nameOf(field.key), hint: words.hintOf(field), kind }
    }
    const kind = PROFILE_FIELD_KINDS[target.field]
    return {
        title: words.t(`fields.${words.vendor}.${target.field}.title`),
        hint: words.t(`fields.${words.vendor}.${target.field}.hint`),
        kind: kind === "switch" ? "text" : kind,
    }
}

/** What one of the editor's lists offers. */
export const choicesOfTarget = (words: SetupWords, target: SetupTarget): ReadonlyArray<WorkbenchChoice> => {
    if (target.kind === "bank") return SHOP_BANKS.map((bank) => ({ id: bank, label: bank }))
    return target.kind === "setting" ? words.choicesOf(target.field) : []
}

/** True when the editor may take something away: a picture that stands, or one of several bank accounts. */
export const isTargetRemovable = (shop: Shop | undefined, target: SetupTarget): boolean => {
    if (shop === undefined) return false
    if (target.kind === "bank") return target.id !== "" && shop.bankAccounts.length > 1
    if (target.kind !== "profile" || PROFILE_FIELD_KINDS[target.field] !== "picture") return false
    const account = shop.accounts[target.place]
    return (target.field === "cover" ? account.cover : account.logo) !== null
}
