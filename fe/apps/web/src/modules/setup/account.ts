import { PROFILE_FIELD_KINDS, shopPictureUrl, type ProfileFieldName, type SetupSection } from "@/modules/config"
import type {
    SetupGroup,
    SetupRow,
    Shop,
    ShopPlaceAccount,
    SimulationVendorView,
    VendorAccountField,
} from "@/modules/types"
import {
    accountRows,
    addressRow,
    settingRow,
    setupRowId,
    shownSettingFields,
    webhookRow,
    type SetupWords,
} from "./rows"

/** True for a name the web can show and change as part of a shop's profile. */
export const isProfileFieldName = (name: string): name is ProfileFieldName => Object.hasOwn(PROFILE_FIELD_KINDS, name)

const shownRow = (words: SetupWords, place: ShopPlaceAccount, name: ProfileFieldName): SetupRow => {
    const kind = PROFILE_FIELD_KINDS[name]
    const row = { id: setupRowId.shown(name), title: words.labelOf(name) }
    if (kind === "switch") return { ...row, value: words.noteOf(name), isOn: place.verified }
    if (kind === "picture") {
        const id = name === "cover" ? place.cover : place.logo
        return {
            ...row,
            value: words.noteOf(name) || (id === null ? words.t("empty") : ""),
            command: words.t(id === null ? "pick" : "change"),
            isRemovable: id !== null,
            picture: id === null ? "" : shopPictureUrl(id),
        }
    }
    return { ...row, value: "", look: kind === "long" ? "long" : "text", typed: String(place[name]) }
}

/** What the vendor shows of the shop. A vendor with no API shows no name of its own. */
const shownGroup = (words: SetupWords, place: ShopPlaceAccount, view: SimulationVendorView): SetupGroup => {
    const shows = view.accountForm?.shows ?? []
    const names = [...(view.hasApi ? ["name"] : []), ...shows].filter(isProfileFieldName)
    return { id: "shown", title: words.t("sections.shown"), rows: names.map((name) => shownRow(words, place, name)) }
}

/** Whether a secret stands, in the reader's words. */
const secretState = (words: SetupWords, stands: boolean | undefined): string =>
    words.t(stands === true ? "secretSet" : "empty")

/** The codes and keys the vendor calls the account by. */
const fieldRows = (
    words: SetupWords,
    place: ShopPlaceAccount,
    fields: ReadonlyArray<VendorAccountField>,
): ReadonlyArray<SetupRow> =>
    fields.map((field) => ({
        id: setupRowId.field(field.key),
        title: words.labelOf(field.key),
        // a secret is never read back: its field starts empty and only says whether one stands
        look: field.isSecret ? ("writeonly" as const) : ("text" as const),
        typed: field.isSecret ? "" : (place.fields[field.key] ?? ""),
        isRemovable: field.isSecret && place.secrets[field.key] === true,
        value: field.isSecret ? secretState(words, place.secrets[field.key]) : "",
    }))

/** What customers see of the shop, where the web sets out the groups of a vendor's tab itself. */
export const profileGroups = (
    words: SetupWords,
    sections: ReadonlyArray<SetupSection>,
    shop: Shop,
    view: SimulationVendorView,
): ReadonlyArray<SetupGroup> => {
    const place = shop.places[view.id]
    if (place === undefined) return []
    const fields = view.accountForm?.fields ?? []
    const rowsOf = (name: string): ReadonlyArray<SetupRow> => {
        if (isProfileFieldName(name)) return [shownRow(words, place, name)]
        return fieldRows(
            words,
            place,
            fields.filter((field) => field.key === name),
        )
    }
    return sections.map((section) => ({
        id: section.id,
        title: words.t(`sections.${section.id}`),
        rows: section.fields.flatMap((name) => rowsOf(name)),
    }))
}

const connectionRows = (
    words: SetupWords,
    shop: Shop,
    place: ShopPlaceAccount,
    view: SimulationVendorView,
): ReadonlyArray<SetupRow> => [
    ...(view.hasApi ? [addressRow(words, view.origin)] : []),
    ...fieldRows(words, place, view.accountForm?.fields ?? []),
    ...accountRows(words, shop, view),
    ...(view.hasWebhook && view.webhookBy !== "call" ? [webhookRow(words, view)] : []),
    ...shownSettingFields(view).map((field) => settingRow(words, field, view.settings.values[field.key] ?? "")),
]

/** The tab of a vendor that declares the form of an account: drawn from that form alone. */
export const declaredGroups = (
    words: SetupWords,
    shop: Shop,
    view: SimulationVendorView,
): ReadonlyArray<SetupGroup> => {
    const place = shop.places[view.id]
    if (place === undefined) return []
    const connection = connectionRows(words, shop, place, view)
    const connect =
        connection.length === 0 ? [] : [{ id: "connect", title: words.t("sections.connect"), rows: connection }]
    const shown = shownGroup(words, place, view)
    // a vendor that shows nothing of the account (keys only) gets no empty heading
    return shown.rows.length === 0 ? connect : [shown, ...connect]
}
