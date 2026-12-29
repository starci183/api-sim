import { Test } from "@nestjs/testing"
import { pngBytes, pngUrl } from "@tests/fixtures/builders/world.builder"
import {
    checkedShopPicture,
    pictureHeaders,
    pictureIdIn,
    readShopPicture,
    screenPicture,
    SHOP_PICTURE_MAX_BYTES,
} from "./shop-picture.policy"

const SUBJECT: unique symbol = Symbol("simulation.shop-picture.policy")

/** The functions under test. */
interface Subject {
    readonly checkedShopPicture: typeof checkedShopPicture
    readonly pictureHeaders: typeof pictureHeaders
    readonly pictureIdIn: typeof pictureIdIn
    readonly readShopPicture: typeof readShopPicture
    readonly screenPicture: typeof screenPicture
}

/** The policy, resolved through a testing module. */
const build = async () => {
    const moduleRef = await Test.createTestingModule({
        providers: [
            {
                provide: SUBJECT,
                useValue: { checkedShopPicture, pictureHeaders, pictureIdIn, readShopPicture, screenPicture },
            },
        ],
    }).compile()
    return moduleRef.get<Subject>(SUBJECT)
}

const urlOf = (type: string, bytes: Buffer): string => `data:${type};base64,${bytes.toString("base64")}`

/** A JPEG up to its frame head, with a comment segment before it. */
const jpegBytes = (width: number, height: number): Buffer => {
    const frame = Buffer.from([0xff, 0xc0, 0x00, 0x11, 0x08, 0, 0, 0, 0, 0x03])
    frame.writeUInt16BE(height, 5)
    frame.writeUInt16BE(width, 7)
    return Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xfe, 0x00, 0x04, 0x41, 0x42]), frame])
}

/** A WebP with the extended head. */
const webpBytes = (width: number, height: number): Buffer => {
    const bytes = Buffer.alloc(30)
    bytes.write("RIFF", 0, "latin1")
    bytes.write("WEBPVP8X", 8, "latin1")
    bytes.writeUIntLE(width - 1, 24, 3)
    bytes.writeUIntLE(height - 1, 27, 3)
    return bytes
}

describe("a picture of a shop", () => {
    it.each([
        ["image/png", pngBytes(20, 30)],
        ["image/jpeg", jpegBytes(20, 30)],
        ["image/webp", webpBytes(20, 30)],
    ])("is a %s by its bytes, whatever the address says", async (type, bytes) => {
        const { readShopPicture: read } = await build()

        expect(read(urlOf("image/gif", bytes))).toEqual({ ok: true, picture: { type, bytes } })
    })

    it.each([
        ["an SVG that runs a script", "image/svg+xml", '<svg xmlns="http://www.w3.org/2000/svg" onload="alert(1)"/>'],
        ["a page called a PNG", "image/png", "<!doctype html><script>alert(1)</script>"],
        ["the first bytes of a PNG and then a page", "image/png", "\u0089PNG\r\n\u001a\n<script>alert(1)</script>"],
        ["a GIF", "image/gif", "GIF89a0000000000000000000000000000"],
        ["nothing", "image/png", " "],
    ])("is not %s", async (_name, type, text) => {
        const { readShopPicture: read } = await build()

        expect(read(urlOf(type, Buffer.from(text, "latin1")))).toEqual({ ok: false, fault: "not-a-picture" })
    })

    it.each(["https://example.test/logo.png", "/etc/passwd", "data:text/html;base64,AAAA", "data:image/png,AAAA"])(
        "is never fetched or read from %s",
        async (address) => {
            const { readShopPicture: read } = await build()

            expect(read(address)).toEqual({ ok: false, fault: "not-a-picture" })
        },
    )

    it("has a side of 16 to 4096 pixels and at most one megabyte", async () => {
        const { checkedShopPicture: check } = await build()

        expect(check(pngBytes(15, 40))).toEqual({ ok: false, fault: "too-small" })
        expect(check(pngBytes(16, 16))).toMatchObject({ ok: true })
        expect(check(jpegBytes(4097, 40))).toEqual({ ok: false, fault: "too-large" })
        expect(check(Buffer.concat([pngBytes(), Buffer.alloc(SHOP_PICTURE_MAX_BYTES)]))).toEqual({
            ok: false,
            fault: "too-heavy",
        })
    })

    it("ends on a JPEG whose segments lead nowhere", async () => {
        const { checkedShopPicture: check } = await build()

        expect(check(Buffer.concat([Buffer.from([0xff, 0xd8]), Buffer.alloc(5000, 0xff)]))).toEqual({
            ok: false,
            fault: "not-a-picture",
        })
    })

    it("is served as itself and never as a page", async () => {
        const { pictureHeaders: headers, readShopPicture: read } = await build()
        const found = read(pngUrl())

        expect(found.ok && headers(found.picture)).toMatchObject({
            "content-type": "image/png",
            "x-content-type-options": "nosniff",
            "content-security-policy": "default-src 'none'; sandbox",
        })
    })
})

describe("the address of a kept picture for a screen", () => {
    it("holds the id, which is read back out of it; another text stays as it is", async () => {
        const subject = await build()

        expect(subject.screenPicture("abc")).toBe("/_sim/pictures/abc")
        expect(subject.screenPicture(null)).toBeNull()
        expect(subject.pictureIdIn("/_sim/pictures/abc")).toBe("abc")
        expect(subject.pictureIdIn("data:image/png;base64,AAAA")).toBe("data:image/png;base64,AAAA")
    })
})
