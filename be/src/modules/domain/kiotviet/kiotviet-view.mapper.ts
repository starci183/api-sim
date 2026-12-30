/** The store's records as the API answers them: camelCase keys, numeric ids, the vendor's way of writing a time. */
import type {
    KiotVietBranch,
    KiotVietCustomer,
    KiotVietInvoice,
    KiotVietLine,
    KiotVietOrder,
    KiotVietPayment,
    KiotVietProduct,
    KiotVietRegistration,
    KiotVietStore,
} from "./kiotviet.contracts"
import type { KiotVietRow } from "./kiotviet-page.policy"
import { accountOf, paidOf, totalOf } from "./kiotviet-totals.policy"
import { kiotvietTime, kiotvietWords } from "./kiotviet-words.policy"

const INVOICE_STATUS: Readonly<Record<number, string>> = {
    1: "status.invoiceDone",
    2: "status.invoiceCancelled",
    3: "status.invoiceProcessing",
    5: "status.invoiceUndelivered",
}

// assumed: the order status numbers are not listed anywhere
const ORDER_STATUS: Readonly<Record<number, string>> = {
    1: "status.orderDraft",
    2: "status.orderDelivering",
    3: "status.orderDone",
    4: "status.orderCancelled",
}

/** A number for an id, or null for none. */
const idOf = (id: string | null): number | null => (id === null ? null : Number(id))

/** A branch. */
export const branchView = (store: KiotVietStore, branch: KiotVietBranch): KiotVietRow => ({
    id: Number(branch.id),
    branchName: branch.name,
    branchCode: branch.code,
    contactNumber: branch.phone,
    retailerId: store.retailerId,
    email: branch.email,
    address: branch.address,
    status: branch.status,
    modifiedDate: kiotvietTime(branch.createdDate),
    createdDate: kiotvietTime(branch.createdDate),
})

/** A customer; the totals only when asked for. */
export const customerView = (store: KiotVietStore, customer: KiotVietCustomer, withTotals: boolean): KiotVietRow => {
    const { totalInvoiced, totalPoint, totalRevenue, debt } = accountOf(store, customer.id)
    return {
        id: Number(customer.id),
        code: customer.code,
        name: customer.name,
        gender: customer.gender,
        birthDate: customer.birthDate === null ? null : kiotvietTime(customer.birthDate),
        contactNumber: customer.contactNumber,
        address: customer.address,
        locationName: customer.locationName,
        wardName: customer.wardName,
        email: customer.email,
        organization: customer.organization,
        comments: customer.comments,
        taxCode: customer.taxCode,
        debt,
        ...(withTotals ? { totalInvoiced, totalPoint, totalRevenue } : {}),
        rewardPoint: totalPoint,
        retailerId: store.retailerId,
        type: customer.type,
        isActive: true,
        modifiedDate: kiotvietTime(customer.modifiedDate),
        createdDate: kiotvietTime(customer.createdDate),
    }
}

/** The group names of a customer, as the one-customer answer adds them. */
export const groupNames = (store: KiotVietStore, customer: KiotVietCustomer): string =>
    store.groups
        .filter((group) => customer.groupIds.includes(group.id))
        .map((group) => group.name)
        .join(", ")

/** A product with its stock at each branch. */
export const productView = (store: KiotVietStore, product: KiotVietProduct): KiotVietRow => ({
    id: Number(product.id),
    code: product.code,
    barCode: product.barCode,
    retailerId: store.retailerId,
    allowsSale: true,
    name: product.name,
    fullName: `${product.name} (${product.unit})`,
    categoryId: Number(product.categoryId),
    categoryName: store.categories.find((each) => each.id === product.categoryId)?.name ?? "",
    unit: product.unit,
    conversionValue: 1,
    hasVariants: false,
    basePrice: product.basePrice,
    weight: product.weight,
    isActive: true,
    inventories: product.stock.map((stock) => ({
        productId: Number(product.id),
        productCode: product.code,
        productName: product.name,
        branchId: Number(stock.branchId),
        branchName: store.branches.find((each) => each.id === stock.branchId)?.name ?? "",
        onHand: stock.onHand,
        cost: stock.cost,
        onOrder: 0,
        reserved: stock.reserved,
    })),
    images: [],
    modifiedDate: kiotvietTime(product.modifiedDate),
    createdDate: kiotvietTime(product.createdDate),
})

/** The lines of a document. */
export const lineViews = (store: KiotVietStore, lines: ReadonlyArray<KiotVietLine>): Array<KiotVietRow> =>
    lines.map((line) => {
        const product = store.products.find((each) => each.id === line.productId)
        return {
            productId: Number(line.productId),
            productCode: product?.code ?? "",
            productName: product ? `${product.name} (${product.unit})` : "",
            quantity: line.quantity,
            price: line.price,
            discount: line.discount,
            discountRatio: 0,
            note: line.note,
        }
    })

/** A receipt. */
export const paymentView = (store: KiotVietStore, payment: KiotVietPayment): KiotVietRow => {
    const account = store.bankAccounts.find((each) => each.id === payment.accountId)
    return {
        id: Number(payment.id),
        code: payment.code,
        amount: payment.amount,
        method: payment.method,
        status: 0,
        statusValue: kiotvietWords("status.paid"),
        transDate: kiotvietTime(payment.transDate),
        bankAccount: account?.accountNumber ?? null,
        accountId: idOf(payment.accountId),
    }
}

/** What an invoice and an order show alike. */
const documentView = (store: KiotVietStore, document: KiotVietInvoice | KiotVietOrder): KiotVietRow => {
    const customer = store.customers.find((each) => each.id === document.customerId)
    return {
        id: Number(document.id),
        code: document.code,
        purchaseDate: kiotvietTime(document.purchaseDate),
        branchId: Number(document.branchId),
        branchName: store.branches.find((each) => each.id === document.branchId)?.name ?? "",
        soldById: Number(document.soldById),
        soldByName: store.users.find((each) => each.id === document.soldById)?.name ?? "",
        customerId: idOf(document.customerId),
        customerCode: customer?.code ?? null,
        customerName: customer?.name ?? null,
        total: totalOf(document),
        discount: document.discount,
        status: document.status,
        description: document.description,
        usingCod: false,
        createdDate: kiotvietTime(document.createdDate),
        modifiedDate: kiotvietTime(document.modifiedDate),
    }
}

/** An invoice; its receipts only when asked for. */
export const invoiceView = (store: KiotVietStore, invoice: KiotVietInvoice, withPayment: boolean): KiotVietRow => ({
    ...documentView(store, invoice),
    totalPayment: paidOf(invoice),
    statusValue: kiotvietWords(INVOICE_STATUS[invoice.status] ?? ""),
    ...(withPayment ? { payments: invoice.payments.map((payment) => paymentView(store, payment)) } : {}),
    invoiceDetails: lineViews(store, invoice.lines),
})

/** An order. */
export const orderView = (store: KiotVietStore, order: KiotVietOrder): KiotVietRow => ({
    ...documentView(store, order),
    totalPayment: order.totalPayment,
    statusValue: kiotvietWords(ORDER_STATUS[order.status] ?? ""),
    retailerId: store.retailerId,
    orderDetails: lineViews(store, order.lines),
})

/** A registered webhook; its secret is never shown again. */
export const registrationView = (store: KiotVietStore, hook: KiotVietRegistration): KiotVietRow => ({
    id: Number(hook.id),
    type: hook.type,
    url: hook.url,
    isActive: hook.isActive,
    retailerId: store.retailerId,
    description: hook.description,
})
