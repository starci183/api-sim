/** The pieces the stories at KiotViet are made of. */
import type { ScenarioMoment, ScenarioStepAt, ScenarioWords } from "@modules/domain/scenarios"
import type { KiotVietStore } from "./kiotviet.contracts"
import type { KiotVietConnection, KiotVietNumbered, KiotVietPlace } from "./kiotviet-scenario.contracts"
import type { KiotVietCancelInvoice, KiotVietCompleteOrder } from "./kiotviet.schema"

type Step = ScenarioStepAt<KiotVietPlace>

// long enough for an app that reads the record back before it answers
const APP_TAKES_MS = 15_000

/** The app takes the webhooks of the last thing done. */
export const kiotvietTakes = (title: ScenarioWords): Step => ({
    expect: "delivery",
    what: "answered",
    withinMs: APP_TAKES_MS,
    title,
})

/** The id of the record made last, or null while there is none. */
const newestOf = (records: ReadonlyArray<KiotVietNumbered>): string | null => records.at(-1)?.id ?? null

/** What a step names when it works on the invoice made last. */
export const newestInvoice = ({ state }: ScenarioMoment<KiotVietStore>): KiotVietCancelInvoice | null => {
    const invoiceId = newestOf(state.invoices)
    return invoiceId === null ? null : { invoiceId }
}

/** What a step names when it works on the order taken last. */
export const newestOrder = ({ state }: ScenarioMoment<KiotVietStore>): KiotVietCompleteOrder | null => {
    const orderId = newestOf(state.orders)
    return orderId === null ? null : { orderId }
}

/** The customer added last, or null while there is none. */
export const newestCustomerId = ({ state }: ScenarioMoment<KiotVietStore>): string | null => newestOf(state.customers)

/** True while the app has registered an address KiotViet still sends to: that is how an app is connected here. */
export const hasRegistration = ({ state }: KiotVietConnection): boolean => state.webhooks.some((hook) => hook.isActive)
