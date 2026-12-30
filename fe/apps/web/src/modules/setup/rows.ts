import {
    callAddressOf,
    PROFILE_FIELD_KINDS,
    VENDORS,
    shopPictureUrl,
    type ProfileFieldName,
    type SetupSection,
    type VendorId,
    type ShopPlace,
} from "@/modules/config"
import type {
    SetupGroup,
    SetupRow,
    Shop,
    ShopAccount,
    SimulationSettingField,
    SimulationVendorView,
    VendorAccountField,
    WorkbenchChoice,
} from "@/modules/types"

/** The id of a row of the profile, of the app part, of a bank account and of the commands. */
export const setupRowId = {
    profile: (place: ShopPlace, field: ProfileFieldName): string => `profile:${place}:${field}`,
    setting: (key: string): string => `setting:${key}`,
    bank: (id: string): string => `bank:${id}`,
    webhook: "webhook",
    address: "address",
    newBank: "bank:",
    shown: (field: ProfileFieldName): string => `shown:${field}`,
    field: (key: string): string => `field:${key}`,
    account: "account",
}

/** The key each way of proving a SePay webhook uses; only the chosen way's key is shown. */
const KEY_OF_MODE: Readonly<Record<string, string>> = { webhookApiKey: "apikey", webhookSecret: "hmac" }

/** The fields the view declares that stand on screen. */
export const shownSettingFields = (view: SimulationVendorView): ReadonlyArray<SimulationSettingField> =>
    view.fields.filter((field) => {
        const mode = KEY_OF_MODE[field.key]
        return mode === undefined || view.settings.values.authMode === mode
    })

/** The words a tab's rows are written in, resolved by the hook. */
export interface SetupWords {
    readonly vendor: VendorId
    readonly t: (key: string, values?: Readonly<Record<string, string>>) => string
    /** The sentence under a profile field, empty where there is nothing to say. */
    readonly profileHint: (field: ProfileFieldName) => string
    readonly followers: (count: number) => string
    /** The label of a value of an account a vendor declares: its own word, a common one, or the key itself. */
    readonly labelOf: (name: string) => string
    /** The sentence under such a value, empty where there is nothing to say. */
    readonly noteOf: (name: string) => string
    /** What is said of a value of another form. */
    readonly refusalOf: (field: VendorAccountField) => string
    readonly nameOf: (key: string) => string
    readonly hintOf: (field: SimulationSettingField) => string
    readonly choicesOf: (field: SimulationSettingField) => ReadonlyArray<WorkbenchChoice>
}

const profileValue = (words: SetupWords, account: ShopAccount, field: ProfileFieldName): string => {
    const kind = PROFILE_FIELD_KINDS[field]
    if (kind === "picture" || kind === "switch") return words.profileHint(field)
    if (field === "followers") return words.followers(account.followers)
    const value = String(account[field])
    return value === "" ? words.t("empty") : value
}

const profileRow = (words: SetupWords, place: ShopPlace, account: ShopAccount, field: ProfileFieldName): SetupRow => {
    const kind = PROFILE_FIELD_KINDS[field]
    const row = {
        id: setupRowId.profile(place, field),
        title: words.t(`fields.${words.vendor}.${field}.title`),
        value: profileValue(words, account, field),
    }
    if (kind === "switch") return { ...row, isOn: account.verified }
    if (kind !== "picture") return { ...row, command: words.t("change") }
    const id = field === "cover" ? account.cover : account.logo
    return { ...row, command: words.t("change"), picture: id === null ? "" : shopPictureUrl(id) }
}

/** What customers see of the shop at the vendor. */
export const profileGroups = (
    words: SetupWords,
    sections: ReadonlyArray<SetupSection>,
    shop: Shop,
): ReadonlyArray<SetupGroup> =>
    sections.map((section) => ({
        id: section.id,
        title: words.t(`sections.${section.id}`),
        rows: section.fields.map((field) => profileRow(words, section.place, shop.accounts[section.place], field)),
    }))

/** The bank accounts of the shop, then the row that adds one. */
export const bankGroup = (words: SetupWords, shop: Shop): SetupGroup => ({
    id: "bank",
    title: words.t("sections.bank"),
    rows: [
        ...shop.bankAccounts.map((account) => ({
            id: setupRowId.bank(account.id),
            title: account.bank,
            value: words.t("bankLine", { number: account.number, holder: account.holder }),
            command: words.t("change"),
        })),
        {
            id: setupRowId.newBank,
            title: words.t("addAccount"),
            value: words.t("addAccountHint"),
            command: words.t("add"),
        },
    ],
})

/** The row of one setting the vendor declares. */
export const settingRow = (words: SetupWords, field: SimulationSettingField, value: string): SetupRow => {
    const row = { id: setupRowId.setting(field.key), title: words.nameOf(field.key) }
    if (field.kind === "toggle") return { ...row, value: words.hintOf(field), isOn: value === "true" }
    if (field.kind === "secret") {
        return { ...row, value: words.t(value === "" ? "secretNone" : "secretMade"), command: words.t("see") }
    }
    const chosen = field.kind === "choice" ? words.choicesOf(field).find((each) => each.id === value) : undefined
    const shown = chosen?.label ?? value
    return { ...row, value: shown === "" ? words.t("empty") : shown, command: words.t("change") }
}

/** Where the vendor keeps several connections a shop (SePay's bank accounts), the row that picks one. */
export const accountRows = (words: SetupWords, shop: Shop, view: SimulationVendorView): ReadonlyArray<SetupRow> => {
    if (view.accounts.length <= 1) return []
    const options = view.accounts.map((id) => {
        const account = shop.bankAccounts.find((each) => each.id === id)
        const label = account === undefined ? id : words.t("bankOption", { bank: account.bank, number: account.number })
        return { id, label }
    })
    return [{ id: setupRowId.account, title: words.t("account"), value: view.account, options }]
}

/** The address the webhooks go to; none where the app registers its addresses by call. */
const webhookRows = (words: SetupWords, view: SimulationVendorView): ReadonlyArray<SetupRow> => {
    if (VENDORS[words.vendor].registersWebhooksByCall) return []
    const value = view.settings.webhookUrl === "" ? words.t("empty") : view.settings.webhookUrl
    return [{ id: setupRowId.webhook, title: words.t("webhook"), value, command: words.t("change") }]
}

/** Where the app calls the vendor and where the vendor calls the app; a vendor of which only keys are kept has neither. */
const reachRows = (words: SetupWords, shop: Shop, view: SimulationVendorView): ReadonlyArray<SetupRow> => [
    {
        id: setupRowId.address,
        title: words.t("address"),
        value: callAddressOf(words.vendor, shop.id, view.origin),
        command: words.t("copy"),
    },
    ...webhookRows(words, view),
]

/** What connects the app to this shop at this vendor. */
export const appGroup = (words: SetupWords, shop: Shop, view: SimulationVendorView): SetupGroup => ({
    id: "app",
    title: words.t("sections.app"),
    rows: [
        ...accountRows(words, shop, view),
        ...(VENDORS[words.vendor].keysOnly ? [] : reachRows(words, shop, view)),
        ...shownSettingFields(view).map((field) => settingRow(words, field, view.settings.values[field.key] ?? "")),
    ],
})
