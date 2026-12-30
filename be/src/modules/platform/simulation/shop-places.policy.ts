import type {
    ShopProfile,
    ShopVendorAccount,
    ShopVendorFields,
    SimulationAccountField,
    SimulationAccountForm,
    SimulationAccountOpenField,
    SimulationPlace,
    SimulationShop,
    SimulationVendor,
} from "@modules/platform/simulation-vendor"
import { numberFrom } from "@modules/platform/primitives"
import type { ShopKeyed, ShopVendorAccountInput, ShopVendorAccountInputs } from "./shop-input.contracts"
import { entriesOf, withProfile, type KeptPictures } from "./shop-input.policy"
import { plainProfile, SAMPLE_SHOP_ID } from "./shop.policy"
import { simulationInputError } from "./simulation-input.mapper"

/** The longest value of what a vendor calls an account by. */
export const SHOP_FIELD_MAX = 200

/** A secret is at least this long: the log cannot hide a shorter one without eating plain text. */
const SECRET_MIN = 8

/** A vendor and the form of the account a shop has there. */
export interface AccountVendor {
    /** The vendor id. */
    readonly id: string
    /** Its display name. */
    readonly title: string
    /** The form it declares. */
    readonly form: SimulationAccountForm
}

type Vendors = ReadonlyArray<SimulationVendor>

/** The account of the shop at a vendor, or null where the vendor declares none. */
export const placeOf = (shop: SimulationShop, vendorId: string): SimulationPlace => shop.places[vendorId] ?? null

/** The vendors at which a shop has an account of the form the vendor declares. */
export const accountVendors = (vendors: Vendors): ReadonlyArray<AccountVendor> =>
    vendors.flatMap(({ id, title, account }) => (account ? [{ id, title, form: account }] : []))

/** The first value of a field at a shop: always the same for the same shop, so a reset or a second load gives no other. */
export const firstFieldValue = (vendorId: string, field: SimulationAccountOpenField, shopId: string): string => {
    const { key, initial, initialElsewhere: make } = field
    if (shopId === SAMPLE_SHOP_ID) return initial
    if (typeof make === "function") return make(shopId)
    return `${make.prefix}${numberFrom(make.digits, vendorId, key, shopId)}`
}

/** Whether a value has the form its field asks for; an empty text takes a secret away. */
export const isFieldValue = (field: SimulationAccountField, value: string): boolean => {
    if (field.secret && value === "") return true
    return (
        value.length >= (field.secret ? SECRET_MIN : 0) && value.length <= SHOP_FIELD_MAX && field.pattern.test(value)
    )
}

/** The fields whose values stand in the shop; a secret never does. */
export const openFields = (form: SimulationAccountForm): ReadonlyArray<SimulationAccountOpenField> =>
    form.fields.filter((field) => field.secret !== true)

/** Of the values given, those that may stand in the shop. */
export const openValues = (form: SimulationAccountForm, given: ShopVendorFields): ShopVendorFields => {
    const keys = new Set(openFields(form).map(({ key }) => key))
    return Object.fromEntries(Object.entries(given).filter(([key]) => keys.has(key)))
}

/** What a vendor holds of a shop nobody has set up there: the name, and the first value of each field. */
export const plainPlace = ({ id, form }: AccountVendor, shopId: string, name: string): ShopVendorAccount => ({
    ...plainProfile(name),
    fields: Object.fromEntries(openFields(form).map((field) => [field.key, firstFieldValue(id, field, shopId)])),
})

/** The shop with an account at every vendor there is now: one it has stays, a missing one or a missing field gets its first value. */
export const withPlaces = (vendors: Vendors, shop: SimulationShop): SimulationShop => ({
    ...shop,
    places: Object.fromEntries(
        accountVendors(vendors).map((vendor): [string, ShopVendorAccount] => {
            const plain = plainPlace(vendor, shop.id, shop.name)
            const own = shop.places[vendor.id] ?? (shop.id === SAMPLE_SHOP_ID ? vendor.form.sample : undefined)
            const kept: ShopVendorFields = shop.places[vendor.id]?.fields ?? {}
            const fields = Object.entries(plain.fields).map(([key, first]) => [key, kept[key] ?? first] as const)
            return [vendor.id, { ...plain, ...own, fields: Object.fromEntries(fields) }]
        }),
    ),
})

/** The profile fields a vendor does not show, of those somebody gave. */
export const unshownFields = (form: SimulationAccountForm, given: object): Array<string> => {
    const shown: ReadonlyArray<string> = form.shows
    return Object.entries(given)
        .filter(([name, value]) => !["name", "fields", ...shown].includes(name) && value !== undefined)
        .map(([name]) => name)
}

/** The parts of a profile a vendor shows; the others stay as they are where nobody set the shop up. */
export const shownOf = (form: SimulationAccountForm, profile: ShopProfile): ShopProfile => {
    const shown = new Set<string>(["name", ...form.shows])
    const given = Object.entries(profile).filter(([name]) => shown.has(name))
    return { ...plainProfile(profile.name), ...Object.fromEntries(given) }
}

const withFields = (
    { id, form }: AccountVendor,
    current: ShopVendorFields,
    given: ShopKeyed<string>,
): ShopVendorFields => {
    const read = entriesOf(given).map(([key, raw]) => {
        const at = `places.${id}.fields.${key}`
        const field = form.fields.find((each) => each.key === key)
        if (!field) throw simulationInputError(`${at}: there is no such field.`)
        const value = raw.trim()
        if (!isFieldValue(field, value)) throw simulationInputError(`${at}: ${field.refusal}`)
        return [key, value] as const
    })
    return { ...current, ...openValues(form, Object.fromEntries(read)) }
}

const withPlace = (
    vendor: AccountVendor,
    current: ShopVendorAccount,
    input: ShopVendorAccountInput,
    kept: KeptPictures,
): ShopVendorAccount => {
    const [unshown] = unshownFields(vendor.form, input)
    if (unshown !== undefined)
        throw simulationInputError(`places.${vendor.id}.${unshown}: ${vendor.title} does not show this of a shop.`)
    return {
        ...withProfile(current, input, kept),
        fields: withFields(vendor, current.fields, input.fields ?? {}),
    }
}

/**
 * The shop after what somebody gave of its accounts: each is changed at its vendor alone, a vendor left out keeps its own. A secret
 * is checked like the rest and does not come into the shop.
 */
export const withPlacesInput = (
    vendors: Vendors,
    shop: SimulationShop,
    input: ShopVendorAccountInputs | undefined,
    kept: KeptPictures,
): SimulationShop => {
    const complete = withPlaces(vendors, shop)
    const forms = accountVendors(vendors)
    const changed = entriesOf(input ?? {}).map(([id, given]): [string, ShopVendorAccount] => {
        const vendor = forms.find((each) => each.id === id)
        const current = complete.places[id]
        if (!vendor || !current) throw simulationInputError(`places.${id}: no vendor keeps an account under this name.`)
        return [id, withPlace(vendor, current, given, kept)]
    })
    return { ...complete, places: { ...complete.places, ...Object.fromEntries(changed) } }
}

/** What two shops hold alike though it says whose a call is, as one plain sentence, or null. */
export const sharedPlaceSentence = (
    vendors: Vendors,
    shop: SimulationShop,
    others: ReadonlyArray<SimulationShop>,
): string | null => {
    const taken = accountVendors(vendors).flatMap(({ id, title, form }) =>
        openFields(form)
            .filter(({ key, identity }) => {
                const value = shop.places[id]?.fields[key]
                return identity === true && others.some((other) => other.places[id]?.fields[key] === value)
            })
            .map(({ key }) => `Another shop already has this "${key}" at ${title}. Each shop needs its own.`),
    )
    return taken[0] ?? null
}
