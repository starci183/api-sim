import type { ScenarioAt, ScenarioBook } from "@modules/domain/scenarios"
import type { KiotVietStore } from "./kiotviet.contracts"
import type { KiotVietPlace } from "./kiotviet-scenario.contracts"
import { KIOTVIET_SCENARIO_WORDS } from "./messages/kiotviet-scenario.messages"
import {
    hasRegistration,
    kiotvietTakes,
    newestCustomerId,
    newestInvoice,
    newestOrder,
} from "./kiotviet-scenario.policy"

const { order, lowStock, cancelled, newCustomer } = KIOTVIET_SCENARIO_WORDS

// the branch, the goods and the customer of the sample store
const BRANCH = "41001"
const TEA = "5200001"
const SCARCE = "5200002"
const CUSTOMER = "9100001"

const ORDER: ScenarioAt<KiotVietPlace> = {
    id: "kiotviet-order",
    vendor: "kiotviet",
    title: order.title,
    summary: order.summary,
    customer: "p-an",
    steps: [
        {
            do: "take-order",
            title: order.takes,
            input: () => ({ branchId: BRANCH, productId: TEA, quantity: 2, customerId: CUSTOMER }),
        },
        kiotvietTakes(KIOTVIET_SCENARIO_WORDS.takesOrder),
        { wait: 3000 },
        { do: "complete-order", title: order.collects, input: newestOrder },
        kiotvietTakes(KIOTVIET_SCENARIO_WORDS.takesInvoice),
    ],
}

const LOW_STOCK: ScenarioAt<KiotVietPlace> = {
    id: "kiotviet-low-stock",
    vendor: "kiotviet",
    title: lowStock.title,
    summary: lowStock.summary,
    customer: "p-binh",
    steps: [
        {
            do: "sell",
            title: lowStock.sells,
            input: () => ({ branchId: BRANCH, productId: SCARCE, quantity: 9, method: "Cash" }),
        },
        kiotvietTakes(KIOTVIET_SCENARIO_WORDS.takesStock),
        { wait: 3000 },
        {
            do: "receive-stock",
            title: lowStock.receives,
            input: () => ({ branchId: BRANCH, productId: SCARCE, quantity: 30 }),
        },
        kiotvietTakes(KIOTVIET_SCENARIO_WORDS.takesStock),
    ],
}

const CANCELLED: ScenarioAt<KiotVietPlace> = {
    id: "kiotviet-cancelled",
    vendor: "kiotviet",
    title: cancelled.title,
    summary: cancelled.summary,
    customer: "p-chi",
    steps: [
        {
            do: "sell",
            title: cancelled.sells,
            input: () => ({ branchId: BRANCH, productId: TEA, quantity: 1, method: "Cash" }),
        },
        kiotvietTakes(KIOTVIET_SCENARIO_WORDS.takesInvoice),
        { wait: 3000 },
        { do: "cancel-invoice", title: cancelled.cancels, input: newestInvoice },
        kiotvietTakes(KIOTVIET_SCENARIO_WORDS.takesInvoice),
    ],
}

const NEW_CUSTOMER: ScenarioAt<KiotVietPlace> = {
    id: "kiotviet-customer",
    vendor: "kiotviet",
    title: newCustomer.title,
    summary: newCustomer.summary,
    customer: "p-dung",
    steps: [
        {
            do: "add-customer",
            title: newCustomer.adds,
            input: () => ({ name: KIOTVIET_SCENARIO_WORDS.name, contactNumber: KIOTVIET_SCENARIO_WORDS.phone }),
        },
        kiotvietTakes(KIOTVIET_SCENARIO_WORDS.takesCustomer),
        { wait: 2500 },
        {
            do: "edit-customer",
            title: newCustomer.edits,
            input: (moment) => {
                const customerId = newestCustomerId(moment)
                return customerId === null ? null : { customerId, comments: KIOTVIET_SCENARIO_WORDS.note }
            },
        },
        kiotvietTakes(KIOTVIET_SCENARIO_WORDS.takesCustomer),
    ],
}

/** The stories at KiotViet: an app is there when it has registered an address. */
export const KIOTVIET_SCENARIOS: ScenarioBook<KiotVietStore> = {
    vendor: "kiotviet",
    scenarios: [ORDER, LOW_STOCK, CANCELLED, NEW_CUSTOMER],
    isConnected: hasRegistration,
}
