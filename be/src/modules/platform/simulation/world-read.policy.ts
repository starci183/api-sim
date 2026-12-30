import { partsOf, connectionId } from "./connection.policy"
import { newProfile } from "./profile.policy"
import type {
    ShopAccount,
    ShopBankAccount,
    ShopContent,
    ShopPlace,
    ShopProfile,
    SimulationShop,
    SimulationProfile,
    SimulationVendor,
} from "@modules/platform/simulation-vendor"
import { readShopPicture, type ShopPicture } from "./shop-picture.policy"
import { shopPhone } from "./shop-input.policy"
import { accountVendors, openValues, plainPlace, shownOf } from "./shop-places.policy"
import { givenSecrets } from "./shop-secrets.policy"
import { accountsOf, holderOf, madeBankAccount, plainAccount, plainProfile } from "./shop.policy"
import type { GivenConnection, GivenSettings } from "./simulation-store.service"
import type { LoadedWorld, StoredSecrets, WorldShop } from "./simulation-runtime.contracts"
import { fileProblems } from "./world-check.policy"
import { schemaProblems, type WorldProblem } from "./world-problem.policy"
import type { WorldFile, WorldFileComment, WorldFilePlace, WorldFileProfile, WorldFileShop } from "./world.contracts"
import { worldFileSchema } from "./world.schema"

/** A picture of a file and the id it gets. */
export interface NamedPicture {
    /** Its id. */
    readonly id: string
    /** The picture. */
    readonly picture: ShopPicture
}

/** A file that may be put in place as it stands. */
export interface ReadWorld {
    /** The people and shops, pictures named by their ids. */
    readonly world: LoadedWorld
    /** The pictures to keep. */
    readonly pictures: ReadonlyArray<NamedPicture>
    /** The keys the file brings, by vendor and connection. */
    readonly given: GivenSettings
    /** The secrets of accounts the file brings, by shop. */
    readonly secrets: StoredSecrets
}

/** The world of a file, or every mistake it has. */
export type WorldRead =
    | { readonly ok: true; readonly read: ReadWorld }
    | { readonly ok: false; readonly problems: ReadonlyArray<WorldProblem> }

/** The ids of the pictures of a file by the names it gives them. */
type PictureIds = ReadonlyMap<string, string>

const personOf = (person: WorldFile["people"][number], index: number): SimulationProfile =>
    newProfile(person.id, index + 1, {
        name: person.name,
        ...(person.email === undefined ? {} : { email: person.email }),
        ...(person.phone === undefined ? {} : { phone: person.phone }),
        ...(person.color === undefined ? {} : { color: person.color }),
    })

/** What a place shows: its own word, else the shop's common one, else nothing. */
const profileAt = (shop: WorldFileShop, own: WorldFileProfile, ids: PictureIds): ShopProfile => {
    const plain = plainProfile(shop.name)
    const logo = own.logo ?? shop.logo
    const cover = own.cover ?? shop.cover
    return {
        name: own.name ?? shop.name,
        logo: logo === undefined ? null : (ids.get(logo) ?? null),
        cover: cover === undefined ? null : (ids.get(cover) ?? null),
        kind: own.kind ?? shop.kind ?? plain.kind,
        description: own.description ?? shop.description ?? plain.description,
        greeting: own.greeting ?? shop.greeting ?? plain.greeting,
        phone: shopPhone(own.phone ?? shop.phone ?? plain.phone),
        address: own.address ?? shop.address ?? plain.address,
        followers: own.followers ?? shop.followers ?? plain.followers,
        verified: own.verified ?? shop.verified ?? plain.verified,
    }
}

const accountAt = (shop: WorldFileShop, place: ShopPlace, ids: PictureIds): ShopAccount => {
    const own: WorldFilePlace = shop[place] ?? {}
    return {
        ...profileAt(shop, own, ids),
        handle: own.handle ?? plainAccount(shop.id, place, shop.name).handle,
    }
}

const placesOf = (
    shop: WorldFileShop,
    ids: PictureIds,
    vendors: ReadonlyArray<SimulationVendor>,
): SimulationShop["places"] =>
    Object.fromEntries(
        accountVendors(vendors).map((vendor) => {
            const own = shop.places?.[vendor.id] ?? {}
            const { fields } = plainPlace(vendor, shop.id, shop.name)
            return [
                vendor.id,
                {
                    ...shownOf(vendor.form, profileAt(shop, own, ids)),
                    fields: { ...fields, ...openValues(vendor.form, own.fields ?? {}) },
                },
            ]
        }),
    )

const bankAccountsOf = (shop: WorldFileShop): Array<ShopBankAccount> =>
    shop.bankAccounts?.map((account, index) => ({
        id: account.id ?? account.number,
        bank: account.bank,
        number: account.number,
        holder: holderOf(account.holder ?? shop.name),
        connection: account.connection ?? (index === 0 ? "" : (account.id ?? account.number)),
        balance: account.balance ?? 0,
    })) ?? [madeBankAccount(shop.id, shop.name)]

const commentOf = ({
    from,
    text,
    at,
    replies = [],
}: WorldFileComment): ShopContent["posts"][number]["comments"][number] => ({
    personId: from === "shop" ? null : from,
    text,
    at,
    replies: replies.map((reply) => commentOf(reply)),
})

/** The names of the people of a file by their ids. */
type PeopleNames = ReadonlyMap<string, string>

const reviewsOf = (file: WorldFileShop, names: PeopleNames): NonNullable<ShopContent["reviews"]> =>
    (file.reviews ?? []).map(({ person, name, stars, text, at, reply }) => ({
        personId: person ?? null,
        name: (person === undefined ? name : names.get(person)) ?? "",
        stars,
        text: text ?? "",
        at,
        reply: reply ?? null,
    }))

const contentOf = (file: WorldFileShop, accounts: ReadonlyArray<ShopBankAccount>, ids: PictureIds): ShopContent => {
    const pictureOf = (name: string | undefined): string | null => (name === undefined ? null : (ids.get(name) ?? null))
    const accountOf = (named: string | undefined): string =>
        (accounts.find((account) => account.id === named || account.number === named) ?? accounts[0])?.id ?? ""
    return {
        posts: (file.posts ?? []).map((post) => ({
            on: post.on,
            text: post.text,
            picture: pictureOf(post.picture),
            likes: post.likes ?? 0,
            at: post.at,
            comments: (post.comments ?? []).map((comment) => commentOf(comment)),
        })),
        conversations: (file.conversations ?? []).map((conversation) => ({
            on: conversation.on,
            personId: conversation.person,
            messages: conversation.messages.map((message) => ({
                from: message.from,
                text: message.text ?? "",
                picture: pictureOf(message.picture),
                at: message.at,
            })),
        })),
        transactions: (file.transactions ?? []).map((transfer) => ({
            accountId: accountOf(transfer.account),
            amount: transfer.amount,
            direction: transfer.direction ?? "in",
            content: transfer.content,
            at: transfer.at,
        })),
    }
}

const shopOf = (
    file: WorldFileShop,
    ids: PictureIds,
    names: PeopleNames,
    vendors: ReadonlyArray<SimulationVendor>,
): WorldShop => {
    const bankAccounts = bankAccountsOf(file)
    const accounts = accountsOf((place) => accountAt(file, place, ids))
    return {
        shop: { id: file.id, name: file.name, accounts, places: placesOf(file, ids, vendors), bankAccounts },
        content: { ...contentOf(file, bankAccounts, ids), reviews: reviewsOf(file, names) },
    }
}

/** The connection a row of keys is about. */
const connectionOf = (vendor: SimulationVendor, shop: SimulationShop, account: string | undefined): string => {
    const wanted = shop.bankAccounts.find((each) => each.id === account || each.number === account)?.connection
    const parts = partsOf(vendor, shop)
    return connectionId(shop.id, parts.find((part) => part === wanted) ?? parts[0] ?? "")
}

const givenOf = (
    file: WorldFile,
    shops: ReadonlyArray<WorldShop>,
    vendors: ReadonlyArray<SimulationVendor>,
): GivenSettings =>
    Object.fromEntries(
        vendors.map((vendor) => {
            const rows = file.shops.flatMap((shop, index) =>
                (shop.keys ?? [])
                    .filter((row) => row.vendor === vendor.id)
                    .flatMap((row): Array<readonly [string, GivenConnection]> => {
                        const stored = shops[index]?.shop
                        if (!stored) return []
                        const { webhookUrl, values = {} } = row
                        const said = { values, ...(webhookUrl === undefined ? {} : { webhookUrl }) }
                        return [[connectionOf(vendor, stored, row.account), said]]
                    }),
            )
            return [vendor.id, Object.fromEntries(rows)]
        }),
    )

/**
 * Reads a world file whole, or answers every mistake of it: first those of its shape, then those of what one part says
 * of another. Nothing is kept or changed here.
 */
export const readWorld = (
    value: unknown,
    now: Date,
    vendors: ReadonlyArray<SimulationVendor>,
    newPictureId: () => string,
): WorldRead => {
    const parsed = worldFileSchema.safeParse(value)
    if (!parsed.success)
        return { ok: false, problems: parsed.error.issues.flatMap((issue) => schemaProblems(value, issue)) }
    const file = parsed.data
    const problems = fileProblems(file, now, vendors)
    if (problems.length > 0) return { ok: false, problems }
    const pictures = Object.entries(file.pictures ?? {}).flatMap(([name, url]) => {
        const read = readShopPicture(url)
        return read.ok ? [{ name, id: newPictureId(), picture: read.picture }] : []
    })
    const ids: PictureIds = new Map(pictures.map(({ name, id }) => [name, id]))
    const names: PeopleNames = new Map(file.people.map(({ id, name }) => [id, name]))
    const shops = file.shops.map((shop) => shopOf(shop, ids, names, vendors))
    return {
        ok: true,
        read: {
            world: {
                name: file.name ?? "",
                people: file.people.map((person, index) => personOf(person, index)),
                shops,
            },
            pictures: pictures.map(({ id, picture }) => ({ id, picture })),
            given: givenOf(file, shops, vendors),
            secrets: Object.fromEntries(file.shops.map(({ id, places }) => [id, givenSecrets(vendors, places)])),
        },
    }
}
