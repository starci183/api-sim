import type {
    ShopBankAccount,
    ShopComment,
    ShopContent,
    ShopConversation,
    ShopPlace,
    ShopPost,
    ShopProfile,
    ShopReport,
    ShopReview,
    ShopTransaction,
    SimulationShop,
    SimulationProfile,
} from "@modules/platform/simulation-vendor"
import { plainPlace, type AccountVendor } from "./shop-places.policy"
import { plainAccount, SHOP_PLACES } from "./shop.policy"
import { WORLD_LIMITS } from "./world-limits.policy"
import type {
    WorldFile,
    WorldFileComment,
    WorldFilePlace,
    WorldFileProfile,
    WorldFileShop,
    WorldFileVendorPlace,
} from "./world.contracts"

/** Finds the name a picture has in the file; undefined when the file cannot hold it. */
export type PictureName = (picture: string | null) => string | undefined

/** One shop to write, with what its vendors tell of it. */
export interface WrittenShop {
    /** The shop. */
    readonly shop: SimulationShop
    /** The reports of the vendors, all put together. */
    readonly report: ShopReport
    /** The rows of keys, when the person asked for them. */
    readonly keys?: NonNullable<WorldFileShop["keys"]>
}

/** What a file is written from. */
export interface WrittenWorld {
    /** What the file calls itself. */
    readonly name: string
    /** The people. */
    readonly people: ReadonlyArray<SimulationProfile>
    /** The shops, the first one first. */
    readonly shops: ReadonlyArray<WrittenShop>
    /** The vendors that declare the form of an account. */
    readonly vendors: ReadonlyArray<AccountVendor>
    /** The pictures of the file by name, as `data:` URLs. */
    readonly pictures: Readonly<Record<string, string>>
    /** The name of each picture. */
    readonly nameOf: PictureName
    /** No time of the file is later: a moved clock must not make it a file of the future. */
    readonly now: Date
}

/** The newest entries a file has room for. */
const newest = <Item>(items: ReadonlyArray<Item>, most: number): ReadonlyArray<Item> => items.slice(-most)

/** What a person set, or nothing where the place shows what it would show anyway. */
const said = <Value>(value: Value, plain: Value): Value | undefined => (value === plain ? undefined : value)

const profileOf = (profile: ShopProfile, plain: ShopProfile, nameOf: PictureName): WorldFileProfile => ({
    name: said(profile.name, plain.name),
    kind: said(profile.kind, plain.kind),
    description: said(profile.description, plain.description),
    greeting: said(profile.greeting, plain.greeting),
    phone: said(profile.phone, plain.phone),
    address: said(profile.address, plain.address),
    followers: said(profile.followers, plain.followers),
    verified: said(profile.verified, plain.verified),
    logo: nameOf(profile.logo),
    cover: nameOf(profile.cover),
})

const isEmpty = (written: object): boolean => Object.values(written).every((value) => value === undefined)

const accountOf = (shop: SimulationShop, place: ShopPlace, nameOf: PictureName): WorldFilePlace | undefined => {
    const account = shop.accounts[place]
    const plain = plainAccount(shop.id, place, shop.name)
    const written = { ...profileOf(account, plain, nameOf), handle: said(account.handle, plain.handle) }
    return isEmpty(written) ? undefined : written
}

/** The accounts at the vendors that declare one, as far as somebody set them up. */
const placesOf = (
    shop: SimulationShop,
    vendors: ReadonlyArray<AccountVendor>,
    nameOf: PictureName,
): Pick<WorldFileShop, "places"> => {
    const written = vendors.flatMap((vendor): Array<[string, WorldFileVendorPlace]> => {
        const place = shop.places[vendor.id]
        if (!place) return []
        const plain = plainPlace(vendor, shop.id, shop.name)
        const own = Object.entries(place.fields).filter(([key, value]) => value !== plain.fields[key])
        const fields = own.length === 0 ? undefined : Object.fromEntries(own)
        const entry = { ...profileOf(place, plain, nameOf), fields }
        return isEmpty(entry) ? [] : [[vendor.id, entry]]
    })
    return written.length === 0 ? {} : { places: Object.fromEntries(written) }
}

const reviewOf = (
    { personId, name, stars, text, at, reply }: ShopReview,
    people: ReadonlySet<string>,
    timeOf: (time: string) => string,
): NonNullable<WorldFileShop["reviews"]>[number] => {
    const isPerson = personId !== null && people.has(personId)
    return {
        ...(isPerson ? { person: personId } : {}),
        ...(isPerson || name === "" ? {} : { name }),
        stars,
        ...(text === "" ? {} : { text: text.slice(0, WORLD_LIMITS.reviewText) }),
        at: timeOf(at),
        ...(reply === null ? {} : { reply: { text: reply.text, at: timeOf(reply.at) } }),
    }
}

/** What an account held before the first transfer of the file. */
const balanceBefore = (
    { id, balance }: ShopBankAccount,
    transfers: ReadonlyArray<ShopTransaction>,
    now: number | undefined,
): number => {
    if (now === undefined) return balance
    const moved = (direction: ShopTransaction["direction"]): number =>
        transfers
            .filter((transfer) => transfer.accountId === id && transfer.direction === direction)
            .reduce((sum, transfer) => sum + transfer.amount, 0)
    return Math.max(0, now - moved("in") + moved("out"))
}

const fileOf = (world: WrittenWorld, { shop, report, keys }: WrittenShop): WorldFileShop => {
    const { nameOf } = world
    const people = new Set(world.people.map(({ id }) => id))
    const at = (time: string): string => new Date(Math.min(Date.parse(time), world.now.getTime())).toISOString()
    const withPicture = (picture: string | null) => {
        const name = nameOf(picture)
        return name === undefined ? {} : { picture: name }
    }
    const commentOf = (comment: ShopComment): Array<WorldFileComment> => {
        if (comment.personId !== null && !people.has(comment.personId)) return []
        const text = comment.text.slice(0, WORLD_LIMITS.commentText)
        if (text.trim() === "") return []
        const replies = newest(comment.replies, WORLD_LIMITS.replies).flatMap((reply) =>
            commentOf({ ...reply, replies: [] }),
        )
        return [
            { from: comment.personId ?? "shop", text, at: at(comment.at), ...(replies.length > 0 ? { replies } : {}) },
        ]
    }
    const postOf = (post: ShopPost): NonNullable<WorldFileShop["posts"]>[number] => ({
        on: post.on,
        text: post.text.slice(0, WORLD_LIMITS.text),
        ...withPicture(post.picture),
        likes: post.likes,
        at: at(post.at),
        comments: newest(post.comments, WORLD_LIMITS.comments).flatMap((comment) => commentOf(comment)),
    })
    const chatOf = (chat: ShopConversation): NonNullable<WorldFileShop["conversations"]> => {
        const messages = newest(chat.messages, WORLD_LIMITS.messages)
            .map((message) => ({
                from: message.from,
                ...(message.text === "" ? {} : { text: message.text.slice(0, WORLD_LIMITS.text) }),
                ...withPicture(message.picture),
                at: at(message.at),
            }))
            .filter((message) => message.text !== undefined || message.picture !== undefined)
        return people.has(chat.personId) && messages.length > 0
            ? [{ on: chat.on, person: chat.personId, messages }]
            : []
    }
    const transactions = newest(report.transactions ?? [], WORLD_LIMITS.transactions)
    const accounts = Object.fromEntries(
        SHOP_PLACES.flatMap((place) => {
            const written = accountOf(shop, place, nameOf)
            return written === undefined ? [] : [[place, written]]
        }),
    )
    return {
        id: shop.id,
        name: shop.name,
        ...accounts,
        ...placesOf(shop, world.vendors, nameOf),
        bankAccounts: shop.bankAccounts.map((account) => ({
            id: account.id,
            bank: account.bank,
            number: account.number,
            holder: account.holder,
            connection: account.connection,
            balance: balanceBefore(account, transactions, report.balances?.[account.id]),
        })),
        posts: newest(report.posts ?? [], WORLD_LIMITS.posts).map((post) => postOf(post)),
        conversations: newest(report.conversations ?? [], WORLD_LIMITS.conversations).flatMap((chat) => chatOf(chat)),
        reviews: newest(report.reviews ?? [], WORLD_LIMITS.reviews).map((review) => reviewOf(review, people, at)),
        transactions: transactions.map((transfer) => ({
            account: transfer.accountId,
            amount: transfer.amount,
            direction: transfer.direction,
            content: transfer.content.slice(0, WORLD_LIMITS.transferText),
            at: at(transfer.at),
        })),
        ...(keys === undefined ? {} : { keys }),
    }
}

/** Something with a time. */
interface Dated {
    readonly at: string
}

const byTime = (one: Dated, two: Dated): number => Date.parse(one.at) - Date.parse(two.at)

/** The reports of several vendors about one shop as one; every list oldest first. */
export const joinedReport = (reports: ReadonlyArray<ShopReport>): ShopReport & ShopContent => {
    return {
        posts: reports.flatMap((report) => report.posts ?? []).toSorted(byTime),
        conversations: reports.flatMap((report) => report.conversations ?? []),
        transactions: reports.flatMap((report) => report.transactions ?? []).toSorted(byTime),
        reviews: reports.flatMap((report) => report.reviews ?? []).toSorted(byTime),
        balances: Object.fromEntries(reports.flatMap((report) => Object.entries(report.balances ?? {}))),
    }
}

/** The world as a file that loads again; it leaves out what a file cannot hold. */
export const writeWorld = (world: WrittenWorld): WorldFile => ({
    apiSimWorld: WORLD_LIMITS.version,
    ...(world.name === "" ? {} : { name: world.name }),
    people: newest(world.people, WORLD_LIMITS.people).map(({ id, name, email, phone, color }) => ({
        id,
        name,
        email,
        phone,
        color,
    })),
    pictures: world.pictures,
    shops: world.shops.map((shop) => fileOf(world, shop)),
})
