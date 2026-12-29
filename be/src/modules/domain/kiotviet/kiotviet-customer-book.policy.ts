/** The writes of the customer list, shared by the API and the screen; each sends its webhook. */
import type { SimulationContext, SimulationDeliveryId } from "@modules/platform/simulation-vendor"
import type { KiotVietCustomer, KiotVietCustomerFields, KiotVietStore } from "./kiotviet.contracts"
import { customerEvent, customerGoneEvent } from "./kiotviet-event.policy"

type Context = SimulationContext<KiotVietStore>

/** The fields a write may give; what is absent or null stays as it is. */
export type KiotVietCustomerChange = {
    readonly [Key in keyof KiotVietCustomerFields]?: KiotVietCustomerFields[Key] | null | undefined
}

const FIRST_ID = 9_100_000
const CODE_DIGITS = 6
// the sample holds the first ids, so new ones start past them
const SEEDED = 10

const blank: KiotVietCustomerFields = {
    name: "",
    gender: null,
    birthDate: null,
    contactNumber: "",
    address: "",
    locationName: "",
    wardName: "",
    email: "",
    comments: "",
    type: 0,
    organization: null,
    taxCode: null,
    groupIds: [],
}

const merged = (before: KiotVietCustomerFields, change: KiotVietCustomerChange): KiotVietCustomerFields => {
    const given = Object.fromEntries(
        Object.entries(change).filter(([key, value]) => key in blank && value !== undefined && value !== null),
    )
    return { ...before, ...given }
}

/** A customer just made and the webhooks it queued. */
export interface KiotVietAdded {
    /** The new customer. */
    readonly customer: KiotVietCustomer
    /** The webhooks. */
    readonly deliveryIds: Array<SimulationDeliveryId>
}

/** An organisation names itself and its tax code. */
export const isWholeOrganisation = (fields: KiotVietCustomerChange): boolean =>
    fields.type !== 1 || Boolean(fields.organization && fields.taxCode)

/** A new customer with the next id; a code is made when none is given. */
export const addCustomer = (context: Context, change: KiotVietCustomerChange, code?: string | null): KiotVietAdded => {
    const id = context.nextNumber("customer", FIRST_ID + SEEDED)
    const at = context.now().toISOString()
    const customer: KiotVietCustomer = {
        ...merged(blank, change),
        id: String(id),
        code: code?.length ? code : `KH${String(id - FIRST_ID).padStart(CODE_DIGITS, "0")}`,
        createdDate: at,
        modifiedDate: at,
    }
    context.state.customers.push(customer)
    return { customer, deliveryIds: customerEvent(context, customer) }
}

/** Changes a customer and sends `customer.update`. */
export const changeCustomer = (
    context: Context,
    customer: KiotVietCustomer,
    change: KiotVietCustomerChange,
): Array<SimulationDeliveryId> => {
    Object.assign(customer, merged(customer, change), { modifiedDate: context.now().toISOString() })
    return customerEvent(context, customer)
}

/** Deletes a customer, keeps its id among the removed and sends `customer.delete`. */
export const removeCustomer = (context: Context, customer: KiotVietCustomer): Array<SimulationDeliveryId> => {
    context.state.customers = context.state.customers.filter((each) => each !== customer)
    context.state.removedCustomerIds.push(customer.id)
    return customerGoneEvent(context, customer.id)
}
