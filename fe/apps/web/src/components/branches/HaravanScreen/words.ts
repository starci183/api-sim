import { amountDigits, shopPictureUrl } from "@/modules/config"
import type { DeskData, DeskWords } from "@/modules/types"

/** The words of Haravan's app as the reader made them; empty before the records stand. */
export const haravanSay = (desk: DeskData): DeskWords => (desk.state?.vendor === "haravan" ? desk.state.say : () => "")

/** A sum as the app writes it. */
export const haravanMoney = (say: DeskWords, value: string | number): string =>
    say("money", { sum: amountDigits(value) })

/** Where the shop's logo at Haravan is served; empty when the account has none. */
export const haravanLogo = (desk: DeskData): string =>
    desk.state?.vendor === "haravan" && desk.state.data.logo !== null ? shopPictureUrl(desk.state.data.logo) : ""
