import { isEmailName, isPhone } from "./profile.policy"
import { readShopPicture } from "./shop-picture.policy"
import {
    accountVendors,
    firstFieldValue,
    isFieldValue,
    openFields,
    unshownFields,
    type AccountVendor,
} from "./shop-places.policy"
import { SHOP_PLACES } from "./shop.policy"
import type { SimulationVendor } from "@modules/platform/simulation-vendor"
import { problem, type WorldProblem } from "./world-problem.policy"
import { worldTime } from "./world-time.policy"
import type { WorldFile, WorldFileComment, WorldFileShop } from "./world.contracts"

type Problems = Array<WorldProblem>

/** What the parts of a file may name. */
interface Known {
    readonly now: Date
    readonly people: ReadonlySet<string>
    readonly pictures: ReadonlySet<string>
    readonly chats: ReadonlySet<string>
    readonly posts: ReadonlySet<string>
}

/** The entry of a list with the place it stands at. */
interface Placed {
    readonly at: string
    readonly value: string
}

/** Every value that stands a second time. */
const doubles = (entries: ReadonlyArray<Placed>): Problems =>
    entries
        .filter(({ value }, index) => entries.findIndex((entry) => entry.value === value) < index)
        .map(({ at, value }) => problem(at, "double", { value }))

const pictureProblem = (at: string, name: string | undefined, known: Known): Problems =>
    name === undefined || known.pictures.has(name) ? [] : [problem(at, "no-picture", { value: name })]

const timeProblem = (at: string, value: string, now: Date): Problems => {
    const time = worldTime(value, now)
    if (time === null) return [problem(at, "time")]
    return time > now.getTime() ? [problem(at, "future")] : []
}

const personProblem = (at: string, id: string, known: Known): Problems =>
    known.people.has(id) ? [] : [problem(at, "no-person", { value: id })]

const phoneProblem = (at: string, value: string | undefined): Problems =>
    value === undefined || value.trim() === "" || isPhone(value) ? [] : [problem(at, "phone")]

const peopleProblems = (file: WorldFile): Problems => [
    ...doubles(file.people.map(({ id }, index) => ({ at: `people[${index}].id`, value: id }))),
    ...file.people.flatMap(({ id, email, phone }, index): Problems => {
        const at = `people[${index}]`
        return [
            // A comment says `shop` for the shop itself.
            ...(id === "shop" ? [problem(`${at}.id`, "form")] : []),
            ...(email === undefined || isEmailName(email) ? [] : [problem(`${at}.email`, "form")]),
            ...(phone === undefined || isPhone(phone) ? [] : [problem(`${at}.phone`, "phone")]),
        ]
    }),
]

const pictureProblems = (file: WorldFile): Problems =>
    Object.entries(file.pictures ?? {}).flatMap(([name, url]): Problems => {
        const read = readShopPicture(url)
        return read.ok ? [] : [problem(`pictures.${name}`, read.fault)]
    })

const profileProblems = (at: string, shop: WorldFileShop, known: Known): Problems =>
    [
        { path: at, own: shop },
        ...SHOP_PLACES.map((place) => ({ path: `${at}.${place}`, own: shop[place] ?? {} })),
        ...Object.entries(shop.places ?? {}).map(([id, own]) => ({ path: `${at}.places.${id}`, own })),
    ].flatMap(({ path, own }) => [
        ...pictureProblem(`${path}.logo`, own.logo, known),
        ...pictureProblem(`${path}.cover`, own.cover, known),
        ...phoneProblem(`${path}.phone`, own.phone),
    ])

const placeProblems = (at: string, shop: WorldFileShop, vendors: ReadonlyArray<AccountVendor>): Problems =>
    Object.entries(shop.places ?? {}).flatMap(([id, own]): Problems => {
        const path = `${at}.places.${id}`
        const vendor = vendors.find((each) => each.id === id)
        if (!vendor) return [problem(path, "place", { value: id })]
        return [
            ...unshownFields(vendor.form, own).map((name) => problem(`${path}.${name}`, "unknown", { name })),
            ...Object.entries(own.fields ?? {}).flatMap(([key, value]): Problems => {
                const field = vendor.form.fields.find((each) => each.key === key)
                if (!field) return [problem(`${path}.fields.${key}`, "unknown", { name: key })]
                if (isFieldValue(field, value)) return []
                const wrong = problem(`${path}.fields.${key}`, "form")
                return [{ ...wrong, message: `${wrong.message} ${field.refusal}`, values: { rule: field.refusal } }]
            }),
        ]
    })

/** What a vendor knows a shop by, written in the file or made from the shop's id; the same at two shops would mix them. */
const sharedPlaces = (file: WorldFile, vendors: ReadonlyArray<AccountVendor>): Problems =>
    vendors.flatMap(({ id, form }) =>
        openFields(form)
            .filter(({ identity }) => identity === true)
            .flatMap((field) =>
                doubles(
                    file.shops.map((shop, index) => ({
                        at: `shops[${index}].places.${id}.fields.${field.key}`,
                        value: shop.places?.[id]?.fields?.[field.key] ?? firstFieldValue(id, field, shop.id),
                    })),
                ),
            ),
    )

const commentProblems = (at: string, comment: WorldFileComment, known: Known): Problems => [
    ...(comment.from === "shop" ? [] : personProblem(`${at}.from`, comment.from, known)),
    ...timeProblem(`${at}.at`, comment.at, known.now),
    ...(comment.replies ?? []).flatMap((reply, index) => commentProblems(`${at}.replies[${index}]`, reply, known)),
]

const postProblems = (at: string, shop: WorldFileShop, known: Known): Problems =>
    (shop.posts ?? []).flatMap((post, index) => {
        const path = `${at}.posts[${index}]`
        return [
            ...(known.posts.has(post.on) ? [] : [problem(`${path}.on`, "place", { value: post.on })]),
            ...(post.text.trim() === "" && post.picture === undefined ? [problem(path, "empty")] : []),
            // A post on Instagram always has a picture.
            ...(post.on === "instagram" && post.picture === undefined ? [problem(`${path}.picture`, "required")] : []),
            ...pictureProblem(`${path}.picture`, post.picture, known),
            ...timeProblem(`${path}.at`, post.at, known.now),
            ...(post.comments ?? []).flatMap((comment, order) =>
                commentProblems(`${path}.comments[${order}]`, comment, known),
            ),
        ]
    })

const chatProblems = (at: string, shop: WorldFileShop, known: Known): Problems => {
    const chats = shop.conversations ?? []
    return [
        ...doubles(
            chats.map((chat, index) => ({ at: `${at}.conversations[${index}]`, value: `${chat.on} ${chat.person}` })),
        ),
        ...chats.flatMap((chat, index) => {
            const path = `${at}.conversations[${index}]`
            return [
                ...(known.chats.has(chat.on) ? [] : [problem(`${path}.on`, "place", { value: chat.on })]),
                ...personProblem(`${path}.person`, chat.person, known),
                ...chat.messages.flatMap((message, order) => {
                    const place = `${path}.messages[${order}]`
                    const isEmpty = (message.text ?? "").trim() === "" && message.picture === undefined
                    return [
                        ...(isEmpty ? [problem(place, "empty")] : []),
                        ...pictureProblem(`${place}.picture`, message.picture, known),
                        ...timeProblem(`${place}.at`, message.at, known.now),
                    ]
                }),
            ]
        }),
    ]
}

const reviewProblems = (at: string, shop: WorldFileShop, known: Known): Problems => {
    const reviews = (shop.reviews ?? []).map((review, index) => ({ ...review, path: `${at}.reviews[${index}]` }))
    return [
        ...doubles(
            reviews.flatMap(({ person, path }) =>
                person === undefined ? [] : [{ at: `${path}.person`, value: person }],
            ),
        ),
        ...reviews.flatMap(({ path, person, name, at: time, reply }) => [
            ...(person === undefined ? [] : personProblem(`${path}.person`, person, known)),
            // a person has their own name already
            ...(person === undefined || name === undefined
                ? []
                : [problem(`${path}.name`, "unknown", { name: "name" })]),
            ...timeProblem(`${path}.at`, time, known.now),
            ...(reply === undefined ? [] : timeProblem(`${path}.reply.at`, reply.at, known.now)),
        ]),
    ]
}

const bankProblems = (at: string, shop: WorldFileShop): Problems =>
    doubles(
        (shop.bankAccounts ?? []).map((account, index) => ({
            at: `${at}.bankAccounts[${index}].${account.id === undefined ? "number" : "id"}`,
            value: account.id ?? account.number,
        })),
    )

const transferProblems = (at: string, shop: WorldFileShop, now: Date): Problems => {
    const accounts = shop.bankAccounts ?? []
    const rows = (shop.transactions ?? []).map((row, index) => ({
        ...row,
        path: `${at}.transactions[${index}]`,
        held:
            row.account === undefined ? 0 : accounts.findIndex(({ id, number }) => [id, number].includes(row.account)),
        time: worldTime(row.at, now),
    }))
    const wrong = rows.flatMap((row) => [
        ...(row.held < 0 ? [problem(`${row.path}.account`, "no-account", { value: row.account ?? "" })] : []),
        ...timeProblem(`${row.path}.at`, row.at, now),
    ])
    if (wrong.length > 0) return wrong
    const balances = new Map(accounts.map((account, index) => [index, account.balance ?? 0]))
    return rows
        .toSorted((one, two) => (one.time ?? 0) - (two.time ?? 0))
        .flatMap((row) => {
            const before = balances.get(row.held) ?? 0
            const after = row.direction === "out" ? before - row.amount : before + row.amount
            if (after < 0) return [problem(`${row.path}.amount`, "balance")]
            balances.set(row.held, after)
            return []
        })
}

const keyProblems = (at: string, shop: WorldFileShop, vendors: ReadonlyArray<SimulationVendor>): Problems =>
    (shop.keys ?? []).flatMap((row, index): Problems => {
        const path = `${at}.keys[${index}]`
        const vendor = vendors.find(({ id }) => id === row.vendor)
        if (!vendor) return [problem(`${path}.vendor`, "place", { value: row.vendor })]
        const isAccount =
            row.account === undefined ||
            (shop.bankAccounts ?? []).some(({ id, number }) => [id, number].includes(row.account))
        return [
            ...(row.webhookUrl && !vendor.webhook
                ? [problem(`${path}.webhookUrl`, "unknown", { name: "webhookUrl" })]
                : []),
            ...(isAccount ? [] : [problem(`${path}.account`, "no-account", { value: row.account ?? "" })]),
            ...Object.entries(row.values ?? {}).flatMap(([name, value]) => {
                const field = vendor.settings.find(({ key }) => key === name)
                if (!field) return [problem(`${path}.values.${name}`, "key", { name })]
                const choices = field.kind === "toggle" ? ["true", "false"] : field.choices
                const isChoice = choices === undefined || choices.includes(value)
                return isChoice ? [] : [problem(`${path}.values.${name}`, "choice", { allowed: choices.join(", ") })]
            }),
        ]
    })

/** The keys that say whose a call is; the same one at two shops would open the data of the wrong one. */
const sharedKeys = (file: WorldFile, vendors: ReadonlyArray<SimulationVendor>): Problems => {
    const entries = file.shops.flatMap((shop, index) =>
        (shop.keys ?? []).flatMap((row, order) =>
            Object.entries(row.values ?? {})
                .filter(([name, value]) => {
                    const fields = vendors.find(({ id }) => id === row.vendor)?.settings ?? []
                    return value !== "" && fields.some((field) => field.key === name && field.identity === true)
                })
                .map(([name, value]) => ({
                    at: `shops[${index}].keys[${order}].values.${name}`,
                    value: `${row.vendor} ${name} ${value}`,
                })),
        ),
    )
    // The key itself is not repeated: a file with keys is private.
    return doubles(entries).map(({ at }) => problem(at, "key-taken"))
}

/** What is wrong between the parts of a file whose shape is right. */
export const fileProblems = (file: WorldFile, now: Date, vendors: ReadonlyArray<SimulationVendor>): Problems => {
    const known: Known = {
        now,
        people: new Set(file.people.map(({ id }) => id)),
        pictures: new Set(Object.keys(file.pictures ?? {})),
        chats: new Set(vendors.flatMap((vendor) => vendor.chatPlaces ?? [])),
        posts: new Set(vendors.flatMap((vendor) => vendor.postPlaces ?? [])),
    }
    const forms = accountVendors(vendors)
    const numbers = file.shops.flatMap((shop, index) =>
        (shop.bankAccounts ?? []).map(({ number }, order) => ({
            at: `shops[${index}].bankAccounts[${order}].number`,
            value: number,
        })),
    )
    return [
        ...peopleProblems(file),
        ...pictureProblems(file),
        ...doubles(file.shops.map(({ id }, index) => ({ at: `shops[${index}].id`, value: id }))),
        ...doubles(numbers),
        ...file.shops.flatMap((shop, index) => {
            const at = `shops[${index}]`
            return [
                ...profileProblems(at, shop, known),
                ...placeProblems(at, shop, forms),
                ...bankProblems(at, shop),
                ...postProblems(at, shop, known),
                ...chatProblems(at, shop, known),
                ...reviewProblems(at, shop, known),
                ...transferProblems(at, shop, now),
                ...keyProblems(at, shop, vendors),
            ]
        }),
        ...sharedPlaces(file, forms),
        ...sharedKeys(file, vendors),
    ]
}
