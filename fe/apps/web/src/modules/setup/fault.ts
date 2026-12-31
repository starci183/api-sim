import { SHOP_LIMITS, type ProfileFieldName } from "@/modules/config"
import type { SetupTarget } from "./editor"
import type { SetupWords } from "./rows"

/** The least length the server takes for a secret of an account. */
const SECRET_MIN = 8

const PHONE = /^84\d{9}$/

/** What is wrong with a typed part of the profile, as a key of `workbench.setup.errors`; an empty string for nothing. */
const shownFault = (field: ProfileFieldName, typed: string): string => {
    if (field === "phone") {
        return typed === "" || PHONE.test(typed.replaceAll(/[\s.+-]/g, "").replace(/^0/, "84")) ? "" : "phone"
    }
    if (field === "followers") {
        return /^\d{1,9}$/.test(typed) && Number(typed) <= SHOP_LIMITS.followers ? "" : "number"
    }
    if (field === "name" && typed === "") return "required"
    const limit = new Map<string, number>(Object.entries(SHOP_LIMITS)).get(field)
    return typed.length > (limit ?? Number.POSITIVE_INFINITY) ? "long" : ""
}

/** What is wrong with a value typed into its field, in the reader's words; an empty string for nothing. */
export const typedFault = (words: SetupWords, target: SetupTarget, value: string): string => {
    const typed = value.trim()
    if (target.kind === "webhook") return typed === "" || /^https?:\/\/\S+$/.test(typed) ? "" : words.t("errors.url")
    if (target.kind === "shown") {
        const key = shownFault(target.field, typed)
        return key === "" ? "" : words.t(`errors.${key}`)
    }
    if (target.kind !== "field") return ""
    if (target.field.isSecret && typed.length < SECRET_MIN) return words.t("errors.secretShort")
    return new RegExp(target.field.pattern).test(typed) ? "" : words.refusalOf(target.field)
}
