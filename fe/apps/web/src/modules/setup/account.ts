import { PROFILE_FIELD_KINDS, shopPictureUrl, type ProfileFieldName, type SetupSection } from "@/modules/config"
import type {
    SetupGroup,
    SetupRow,
    Shop,
    ShopPlaceAccount,
    SimulationVendorView,
    VendorAccountField,
} from "@/modules/types"
import { accountRows, settingRow, setupRowId, shownSettingFields, type SetupWords } from "./rows"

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
            command: words.t("change"),
            picture: id === null ? "" : shopPictureUrl(id),
        }
    }
    const value = name === "followers" ? words.followers(place.followers) : String(place[name])
    return {
        ...row,
        value: value === "" ? words.t("empty") : value,
        command: words.t("change"),
    }
}

/** What the vendor shows of the shop. A vendor with no API shows no name of its own. */
const shownGroup = (words: SetupWords, place: ShopPlaceAccount, view: SimulationVendorView): SetupGroup => {
    const shows = view.accountForm?.shows ?? []
    const names = [...(view.hasApi ? ["name"] : []), ...shows].filter(isProfileFieldName)
    return { id: "shown", title: words.t("sections.shown"), rows: names.map((name) => shownRow(words, place, name)) }
}

/** What a row says of one value: the value itself, or of a secret only whether it is set. */
const fieldValue = (words: SetupWords, place: ShopPlaceAccount, field: VendorAccountField): string => {
    if (field.isSecret) return words.t(place.secrets[field.key] === true ? "secretSet" : "empty")
    const value = place.fields[field.key] ?? ""
    return value === "" ? words.t("empty") : value
}

/** The codes and keys the vendor calls the account by. */
const fieldRows = (
    words: SetupWords,
    place: ShopPlaceAccount,
    fields: ReadonlyArray<VendorAccountField>,
): ReadonlyArray<SetupRow> =>
    fields.map((field) => ({
        id: setupRowId.field(field.key),
        title: words.labelOf(field.key),
        value: fieldValue(words, place, field),
        command: words.t("change"),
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

/** Where the webhooks go: a setting the person changes, or what the app has registered by a call of its own. */
const webhookRow = (words: SetupWords, view: SimulationVendorView): SetupRow => {
    const url = view.settings.webhookUrl
    const row = { id: setupRowId.webhook, title: words.t("webhook") }
    if (view.webhookBy === "call") {
        return { ...row, value: url === "" ? words.t("webhookByCallNone") : words.t("webhookByCall", { url }) }
    }
    return { ...row, value: url === "" ? words.t("empty") : url, command: words.t("change") }
}

const connectionRows = (
    words: SetupWords,
    shop: Shop,
    place: ShopPlaceAccount,
    view: SimulationVendorView,
): ReadonlyArray<SetupRow> => [
    ...fieldRows(words, place, view.accountForm?.fields ?? []),
    ...accountRows(words, shop, view),
    ...(view.hasApi
        ? [{ id: setupRowId.address, title: words.t("address"), value: view.origin, command: words.t("copy") }]
        : []),
    ...(view.hasWebhook ? [webhookRow(words, view)] : []),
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
