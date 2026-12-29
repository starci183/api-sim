import { crc32, deflateSync } from "node:zlib"
import type { ControlWorldService } from "@modules/platform/simulation"

type WorldFile = Awaited<ReturnType<ControlWorldService["file"]>>

/** The colour of a picture. */
export type Rgb = readonly [number, number, number]

const HEAD = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])

const chunk = (type: string, data: Buffer): Buffer => {
    const body = Buffer.concat([Buffer.from(type, "latin1"), data])
    const length = Buffer.alloc(4)
    const check = Buffer.alloc(4)
    length.writeUInt32BE(data.length)
    check.writeUInt32BE(crc32(body))
    return Buffer.concat([length, body, check])
}

/** A true PNG of one colour. */
export const pngBytes = (width = 32, height = 32, colour: Rgb = [20, 90, 160]): Buffer => {
    const head = Buffer.alloc(13)
    head.writeUInt32BE(width, 0)
    head.writeUInt32BE(height, 4)
    head.set([8, 2, 0, 0, 0], 8)
    const row = Buffer.concat([Buffer.from([0]), ...Array.from({ length: width }, () => Buffer.from(colour))])
    const pixels = Buffer.concat(Array.from({ length: height }, () => row))
    return Buffer.concat([
        HEAD,
        chunk("IHDR", head),
        chunk("IDAT", deflateSync(pixels)),
        chunk("IEND", Buffer.alloc(0)),
    ])
}

/** A picture as the `data:` URL a person sends. */
export const pngUrl = (colour?: Rgb): string => `data:image/png;base64,${pngBytes(32, 32, colour).toString("base64")}`

/** Two invented shops that sell to one person, each with something the other must never show. */
export const twoShops = (): WorldFile => ({
    apiSimWorld: 1,
    name: "Two shops",
    people: [
        { id: "p-an", name: "Nguyen Van An" },
        { id: "p-binh", name: "Tran Thi Binh", phone: "84900000002" },
    ],
    pictures: { blue: pngUrl([20, 90, 160]), green: pngUrl([30, 140, 70]) },
    shops: [
        {
            id: "tiem-mau",
            name: "Tiem Mau",
            logo: "blue",
            description: "ALPHA description",
            followers: 40,
            verified: true,
            bankAccounts: [
                { id: "main", bank: "Vietcombank", number: "0000555501", balance: 100_000 },
                { id: "second", bank: "ACB", number: "0000555502" },
            ],
            transactions: [
                { account: "main", amount: 70_000, content: "ALPHA order 1", at: "-2d" },
                { account: "second", amount: 90_000, content: "ALPHA order 2", at: "-1d" },
            ],
        },
        {
            id: "quan-thu-hai",
            name: "Quan Thu Hai",
            logo: "green",
            description: "BETA description",
            bankAccounts: [{ id: "main", bank: "MBBank", number: "0000666601" }],
            transactions: [{ amount: 30_000, content: "BETA order 1", at: "-3h" }],
        },
    ],
})
