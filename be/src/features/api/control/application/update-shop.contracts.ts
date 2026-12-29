import type { ControlShopService } from "@modules/platform/simulation"

type ShopInput = Parameters<ControlShopService["update"]>[1]
/** What the operation takes. */
export interface UpdateShopRequest {
    /** The shop to change. */
    readonly id: string
    /** The fields to replace; the others stay. */
    readonly input: ShopInput
}
