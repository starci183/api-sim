import type { SimulationContext, SimulationResponse } from "@modules/platform/simulation-vendor"
import { ZALO_GENDERS } from "./messages/zalo.messages"
import type { ZaloButton, ZaloSharedInfo } from "./zalo.contracts"
import type { ZaloStore } from "./zalo-store.contracts"
import { zaloError } from "./zalo-answer.policy"
import type { ZaloDraft } from "./zalo-chat.policy"
import type { ZaloButtonBody, ZaloContentBody } from "./zalo.schema"

const ID_HEX = 20
const MOST_BUTTONS = 5
const TITLE_LIMIT = 100
const SUBTITLE_LIMIT = 500
const DATA_LIMIT = 1000
const SMS_LIMIT = 160

/** What a message a person can answer with a press holds, without who it is from. */
type Interactive = Omit<ZaloDraft, "from" | "location">

const tooLong = (): SimulationResponse => zaloError(-210, "Parameter exceeds allowable limit")

const isWebAddress = (value: string): boolean => /^https?:\/\//.test(value) && URL.canParse(value)

/** What a button does, or null when its payload does not fit its type. */
const deedOf = ({ type, payload }: ZaloButtonBody): Pick<ZaloButton, "type" | "data" | "note"> | null => {
    if (type === "oa.query.show" || type === "oa.query.hide")
        return typeof payload === "string" && payload !== "" ? { type, data: payload, note: null } : null
    if (typeof payload !== "object") return null
    const { url = "", phone_code: phone = "", content = null } = payload
    if (type === "oa.open.url") return isWebAddress(url) ? { type, data: url, note: null } : null
    if (type === "oa.open.phone") return phone === "" ? null : { type, data: phone, note: null }
    if (type === "oa.open.sms") return phone === "" ? null : { type, data: phone, note: content }
    return null
}

/** A text with up to five buttons under it. */
export const textWithButtons = (
    context: SimulationContext<ZaloStore>,
    content: ZaloContentBody,
): Interactive | SimulationResponse => {
    const asked = content.attachment?.payload.buttons ?? []
    if (!content.text) return zaloError(-201, "message is invalid!")
    if (asked.length === 0) return zaloError(-201, "buttons is invalid!")
    if (asked.length > MOST_BUTTONS) return tooLong()
    const buttons: Array<ZaloButton> = []
    for (const button of asked) {
        const deed = deedOf(button)
        if (deed === null || button.title === "") return zaloError(-201, "buttons is invalid!")
        const isQuery = deed.type === "oa.query.show" || deed.type === "oa.query.hide"
        if (button.title.length > TITLE_LIMIT || (deed.note ?? "").length > SMS_LIMIT) return tooLong()
        if (isQuery && deed.data.length > DATA_LIMIT) return tooLong()
        buttons.push({ id: context.randomHex(ID_HEX), title: button.title, ...deed })
    }
    return { kind: "text", text: content.text, url: null, fileName: null, buttons }
}

/** The card that asks the customer for their name, number and address. */
export const infoRequest = (content: ZaloContentBody): Interactive | SimulationResponse => {
    const { title = "", subtitle = "", image_url: url = "" } = content.attachment?.payload.elements?.[0] ?? {}
    if (title === "" || subtitle === "" || !isWebAddress(url)) return zaloError(-201, "elements is invalid!")
    if (title.length > TITLE_LIMIT || subtitle.length > SUBTITLE_LIMIT) return tooLong()
    return { kind: "request", title, text: subtitle, url, fileName: null, answeredAt: null }
}

/** What a customer shared, in the words of `user_submit_info`. */
export const submittedInfo = (info: ZaloSharedInfo): Readonly<Record<string, unknown>> => ({
    name: info.name,
    phone: info.phone,
    ...(info.birthday === null ? {} : { user_dob: info.birthday }),
    ...(info.gender === null ? {} : { gender: ZALO_GENDERS[info.gender] }),
    full_address: { user_city: info.city, user_ward: info.ward, user_address: info.address },
})

/** The same in the words of the customer detail, which names no ward; empty before anything was shared. */
export const sharedInfo = (info: ZaloSharedInfo | undefined): Readonly<Record<string, unknown>> =>
    info === undefined
        ? {}
        : {
              address: info.address,
              city: info.city,
              phone: info.phone,
              name: info.name,
              ...(info.birthday === null ? {} : { user_dob: info.birthday }),
          }
