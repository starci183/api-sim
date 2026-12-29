import { phoneOf } from "./profile.policy"
import type { ShopAccount, ShopBankAccount, ShopProfile, SimulationShop } from "@modules/platform/simulation-vendor"
import type { ShopAccountInput, ShopBankAccountInput, ShopInput, ShopKeyed } from "./shop-input.contracts"
import {
    accountsOf,
    holderOf,
    madeBankAccount,
    plainAccount,
    SHOP_BANK_ACCOUNTS_MAX,
    SHOP_BANK_NUMBER,
    SHOP_BANKS,
    SHOP_FOLLOWERS_MAX,
    SHOP_HANDLE,
    SHOP_PLACES,
    SHOP_TEXT_MAX,
    type ShopTextField,
} from "./shop.policy"
import { simulationInputError } from "./simulation-input.mapper"

/** The pictures of an input by the `data:` URL they came as, already kept. */
export type KeptPictures = ReadonlyMap<string, string>

const textOf = (field: ShopTextField, value: string): string => {
    const text = value.trim()
    const max = SHOP_TEXT_MAX[field]
    if (field === "name" && text === "") throw simulationInputError(`The name must have 1 to ${max} characters.`)
    if (text.length > max) throw simulationInputError(`The ${field} must have at most ${max} characters.`)
    return text
}

const followersOf = (value: number): number => {
    if (!Number.isInteger(value) || value < 0 || value > SHOP_FOLLOWERS_MAX)
        throw simulationInputError(`The followers must be a whole number from 0 to ${SHOP_FOLLOWERS_MAX}.`)
    return value
}

const handleOf = (value: string): string => {
    if (!SHOP_HANDLE.test(value))
        throw simulationInputError("The name in links must have 2 to 30 letters, digits, dots or underscores.")
    return value
}

/** The phone of a shop: empty, or a Vietnamese number. */
export const shopPhone = (value: string): string => (value.trim() === "" ? "" : phoneOf(value))

/** The kept id of a picture; null takes it away and a missing one stays. */
const pictureOf = (value: string | null | undefined, current: string | null, kept: KeptPictures): string | null => {
    if (value === undefined) return current
    return value === null ? null : (kept.get(value) ?? null)
}

/** The profile after an input: what is given is checked and replaced, the rest stays. */
export const withProfile = (current: ShopProfile, input: ShopAccountInput, kept: KeptPictures): ShopProfile => ({
    name: input.name === undefined ? current.name : textOf("name", input.name),
    logo: pictureOf(input.logo, current.logo, kept),
    cover: pictureOf(input.cover, current.cover, kept),
    kind: input.kind === undefined ? current.kind : textOf("kind", input.kind),
    description: input.description === undefined ? current.description : textOf("description", input.description),
    greeting: input.greeting === undefined ? current.greeting : textOf("greeting", input.greeting),
    phone: input.phone === undefined ? current.phone : shopPhone(input.phone),
    address: input.address === undefined ? current.address : textOf("address", input.address),
    followers: input.followers === undefined ? current.followers : followersOf(input.followers),
    verified: input.verified ?? current.verified,
})

const withAccount = (current: ShopAccount, input: ShopAccountInput, kept: KeptPictures): ShopAccount => ({
    ...withProfile(current, input, kept),
    handle: input.handle === undefined ? current.handle : handleOf(input.handle),
})

/** One account of the list; a new one has a connection of its own, unless it takes the place of the shop's first. */
const bankAccountOf = (shop: SimulationShop, input: ShopBankAccountInput, isFirst: boolean): ShopBankAccount => {
    if (!SHOP_BANKS.includes(input.bank))
        throw simulationInputError(`The bank must be one of: ${SHOP_BANKS.join(", ")}.`)
    const number = input.number.replaceAll(/[\s.-]/g, "")
    if (!SHOP_BANK_NUMBER.test(number)) throw simulationInputError("The account number must have 6 to 19 digits.")
    const holder = input.holder === undefined ? holderOf(shop.name) : holderOf(input.holder)
    const current = shop.bankAccounts.find((account) => account.id === input.id)
    if (input.id !== undefined && !current) throw simulationInputError(`There is no bank account "${input.id}".`)
    return {
        id: current?.id ?? number,
        bank: input.bank,
        number,
        holder,
        connection: current?.connection ?? (isFirst ? "" : number),
        balance: current?.balance ?? 0,
    }
}

const bankAccountsOf = (
    shop: SimulationShop,
    list: ReadonlyArray<ShopBankAccountInput>,
): ReadonlyArray<ShopBankAccount> => {
    if (list.length < 1 || list.length > SHOP_BANK_ACCOUNTS_MAX)
        throw simulationInputError(`A shop has 1 to ${SHOP_BANK_ACCOUNTS_MAX} bank accounts.`)
    const kept = shop.bankAccounts.filter((account) => list.some((input) => input.id === account.id))
    const isFirstFree = kept.every((account) => account.connection !== "")
    const accounts = list.map((input, index) => bankAccountOf(shop, input, isFirstFree && index === 0))
    for (const key of ["id", "number"] as const)
        if (new Set(accounts.map((account) => account[key])).size !== accounts.length)
            throw simulationInputError("Each bank account number may stand once.")
    return accounts
}

const isMap = <Value>(given: ShopKeyed<Value>): given is ReadonlyMap<string, Value> => given instanceof Map

/** What stands under each key, whichever way it was given. */
export const entriesOf = <Value>(given: ShopKeyed<Value>): ReadonlyArray<[string, Value]> =>
    isMap(given) ? [...given] : Object.entries(given)

/** Every picture an input brings, as its `data:` URL. */
export const inputPictures = (input: ShopInput): Array<string> =>
    [...SHOP_PLACES.map((place) => input[place]), ...entriesOf(input.places ?? {}).map(([, account]) => account)]
        .flatMap((account) => [account?.logo, account?.cover])
        .filter((picture): picture is string => typeof picture === "string")

/** The shop after `input`: what is given is checked and replaced at that place alone, the rest stays. */
export const withShopInput = (current: SimulationShop, input: ShopInput, kept: KeptPictures): SimulationShop => {
    const named = { ...current, name: input.name === undefined ? current.name : textOf("name", input.name) }
    return {
        ...named,
        accounts: accountsOf((place) => withAccount(current.accounts[place], input[place] ?? {}, kept)),
        bankAccounts:
            input.bankAccounts === undefined ? current.bankAccounts : bankAccountsOf(named, input.bankAccounts),
    }
}

/** A new shop: the name is required and stands at every place, the rest is empty until somebody sets it. */
export const newShop = (id: string, input: ShopInput, kept: KeptPictures): SimulationShop => {
    const name = textOf("name", input.name ?? "")
    const start: SimulationShop = {
        id,
        name,
        accounts: accountsOf((place) => plainAccount(id, place, name)),
        places: {},
        bankAccounts: [madeBankAccount(id, name)],
    }
    return withShopInput(start, input, kept)
}
