import { PROFILE_FIELD_KINDS, SHOP_BANKS, toStoredPhone, type ProfileFieldName, type ShopPlace } from "@/modules/config"
import type {
    SetupEditorKind,
    SetupOwnRule,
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
    | { readonly kind: "profile"; readonly place: ShopPlace; readonly field: ProfileFieldName }
    | { readonly kind: "setting"; readonly field: SimulationSettingField }
    | { readonly kind: "webhook" }
    /** A part of the profile of the account the vendor declares. */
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

const PLACES: ReadonlyArray<ShopPlace> = ["facebook", "zalo", "tiktok", "google", "telegram"]

/** The place and field a profile row names. */
export interface ProfileRow {
    readonly place: ShopPlace
    readonly field: ProfileFieldName
}

/** The place and field a profile row's id names, or nothing. */
export const profileOfRow = (id: string): ProfileRow | null => {
    const [kind, first = "", second = ""] = id.split(":")
    const place = PLACES.find((each) => each === first)
    return kind === "profile" && place !== undefined && isProfileFieldName(second) ? { place, field: second } : null
}

/** What a row's command edits, and what stands there now. */
export interface OpenedRow {
    readonly target: SetupTarget
    readonly values: SetupValues
}

/** What a row of a declared account edits, or nothing for another row. */
const declaredTargetOfRow = (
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
    const declared = declaredTargetOfRow(id, shop, view)
    if (declared !== null) return declared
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

/** The heading of an editor. */
export interface EditorHead {
    readonly title: string
    readonly hint: string
    readonly kind: SetupEditorKind
}

/** The editor of what the vendor calls the account by; a secret is typed hidden and says it cannot be read back. */
const headOfField = (words: SetupWords, field: VendorAccountField): EditorHead => {
    // a secret is advised to be a test one: the data file of the simulator is not encrypted
    const hint = field.isSecret ? words.t("secretAdvice") : words.noteOf(field.key)
    return { title: words.labelOf(field.key), hint, kind: field.isSecret ? "writeonly" : "text" }
}

/** The form a vendor declares for the value being edited, or nothing where the web's own rule holds. */
export const ownRuleOf = (words: SetupWords, target: SetupTarget | null): SetupOwnRule | undefined =>
    target?.kind === "field"
        ? {
              pattern: target.field.pattern,
              message: words.refusalOf(target.field),
              isSecret: target.field.isSecret,
          }
        : undefined

/** The heading, the hint and the kind of the editor of one target. */
export const titleOfTarget = (words: SetupWords, target: SetupTarget): EditorHead => {
    if (target.kind === "webhook") return { title: words.t("webhook"), hint: words.t("webhookHint"), kind: "text" }
    if (target.kind === "bank") {
        return { title: words.t(target.id === "" ? "addAccount" : "editAccount"), hint: "", kind: "bank" }
    }
    if (target.kind === "field") return headOfField(words, target.field)
    if (target.kind === "shown") {
        const kind = PROFILE_FIELD_KINDS[target.field]
        return {
            title: words.labelOf(target.field),
            hint: words.noteOf(target.field),
            kind: kind === "switch" ? "text" : kind,
        }
    }
    if (target.kind === "setting") {
        const { field } = target
        const kind = field.kind === "secret" || field.kind === "choice" ? field.kind : "text"
        return { title: words.nameOf(field.key), hint: words.hintOf(field), kind }
    }
    const kind = PROFILE_FIELD_KINDS[target.field]
    return {
        title: words.t(`fields.${words.vendor}.${target.field}.title`),
        hint: words.profileHint(target.field),
        kind: kind === "switch" ? "text" : kind,
    }
}

/** What one of the editor's lists offers. */
export const choicesOfTarget = (words: SetupWords, target: SetupTarget): ReadonlyArray<WorkbenchChoice> => {
    if (target.kind === "bank") return SHOP_BANKS.map((bank) => ({ id: bank, label: bank }))
    return target.kind === "setting" ? words.choicesOf(target.field) : []
}

/** The picture the open target holds now: null for none, undefined where the target is no picture. */
const pictureOfTarget = (shop: Shop, target: SetupTarget, vendor: string): string | null | undefined => {
    if (target.kind !== "profile" && target.kind !== "shown") return undefined
    if (PROFILE_FIELD_KINDS[target.field] !== "picture") return undefined
    const account = target.kind === "profile" ? shop.accounts[target.place] : shop.places[vendor]
    return target.field === "cover" ? account?.cover : account?.logo
}

/** True when the editor may take something away: a picture that stands, or one of several bank accounts. */
export const isTargetRemovable = (shop: Shop | undefined, target: SetupTarget, vendor: string): boolean => {
    if (shop === undefined) return false
    if (target.kind === "field") {
        return target.field.isSecret && shop.places[vendor]?.secrets[target.field.key] === true
    }
    if (target.kind === "bank") return target.id !== "" && shop.bankAccounts.length > 1
    return typeof pictureOfTarget(shop, target, vendor) === "string"
}
