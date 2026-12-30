import type { SapoStateOrder } from "@/modules/types"

/** The text tabs over the order list, each with what it keeps. */
export const ORDER_TABS = [
    { id: "all", word: "all", keeps: (_order: SapoStateOrder): boolean => true },
    {
        id: "unsent",
        word: "tabUnsent",
        keeps: (order: SapoStateOrder): boolean => order.cancelled_on === null && order.fulfillment_status === null,
    },
    {
        id: "pickup",
        word: "toShip",
        keeps: (order: SapoStateOrder): boolean =>
            order.cancelled_on === null && order.confirmed && order.fulfillment_status === null,
    },
] as const
