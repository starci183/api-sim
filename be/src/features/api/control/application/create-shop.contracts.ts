import type { ControlCaller, ControlShopService } from "@modules/platform/simulation"

type ShopInput = Parameters<ControlShopService["update"]>[1]
/** What the operation takes. */
export interface CreateShopRequest {
    /** What to set; the rest is made. */
    readonly input: ShopInput
    /** Who asks. */
    readonly caller: ControlCaller
}
