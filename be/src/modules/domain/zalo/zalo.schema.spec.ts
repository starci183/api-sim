import { PICTURE_MAX_URL_LENGTH } from "@modules/platform/simulation-vendor"
import {
    zaloDeliveredSchema,
    zaloFollowSchema,
    zaloMessageSchema,
    zaloSendSchema,
    zaloSignInSchema,
    zaloTemplateSchema,
    zaloUserQuerySchema,
} from "./zalo.schema"

const send = (message: object) => zaloSendSchema.safeParse({ recipient: { user_id: "u1" }, message }).success

const element = (url: string) => ({
    attachment: { type: "template", payload: { template_type: "media", elements: [{ media_type: "image", url }] } },
})

describe("the body of a consultation send", () => {
    it("needs a recipient and a message", () => {
        expect(send({ text: "hi" })).toBe(true)
        expect(zaloSendSchema.safeParse({ message: { text: "hi" } }).success).toBe(false)
        expect(zaloSendSchema.safeParse({ recipient: { user_id: "u1" } }).success).toBe(false)
        expect(zaloSendSchema.safeParse({ recipient: { user_id: "x".repeat(201) }, message: {} }).success).toBe(false)
    })

    it("takes one media element with a web address at most", () => {
        expect(send(element("https://media.example.test/a.png"))).toBe(true)
        expect(send(element("ftp://media.example.test/a.png"))).toBe(false)
        expect(send(element("not an address"))).toBe(false)
        const two = [{ media_type: "image" }, { media_type: "image" }]
        expect(send({ attachment: { type: "template", payload: { elements: two } } })).toBe(false)
    })
})

describe("the body of a template send", () => {
    it("takes text or number values, at most fifty of them", () => {
        const data = (size: number) => Object.fromEntries(Array.from({ length: size }, (_, index) => [`k${index}`, 1]))

        expect(zaloTemplateSchema.safeParse({ template_id: 500001, template_data: data(50) }).success).toBe(true)
        expect(zaloTemplateSchema.safeParse({ template_data: data(51) }).success).toBe(false)
        expect(zaloTemplateSchema.safeParse({ template_data: { k: true } }).success).toBe(false)
        expect(zaloTemplateSchema.safeParse({ phone: 849 }).success).toBe(false)
    })
})

describe("the query of the user calls", () => {
    it("counts from one to fifty from an offset of zero or more", () => {
        const accepts = (query: object) => zaloUserQuerySchema.safeParse(query).success

        expect([accepts({ offset: 0, count: 50 }), accepts({ count: 1 }), accepts({})]).toEqual([true, true, true])
        expect([{ count: 0 }, { count: 51 }, { offset: -1 }, { offset: 1.5 }].filter(accepts)).toEqual([])
    })
})

describe("the bodies of the actions", () => {
    it("refuses unknown members, wrong types and an unknown kind", () => {
        expect(zaloSignInSchema.safeParse({ requestId: "r", allow: "yes" }).success).toBe(false)
        expect(zaloSignInSchema.safeParse({ requestId: "r", allow: true, more: 1 }).success).toBe(false)
        expect(zaloFollowSchema.safeParse({ profileId: "p", following: 1 }).success).toBe(false)
        expect(zaloDeliveredSchema.safeParse({}).success).toBe(false)
        expect(zaloMessageSchema.safeParse({ profileId: "p", kind: "template" }).success).toBe(false)
    })

    it("limits the picture to the length of a one megabyte data URL", () => {
        const accepts = (length: number) =>
            zaloMessageSchema.safeParse({ profileId: "p", picture: "a".repeat(length) }).success

        expect([accepts(PICTURE_MAX_URL_LENGTH), accepts(PICTURE_MAX_URL_LENGTH + 1)]).toEqual([true, false])
    })
})
