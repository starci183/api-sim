/** What one form of the app is: its name, the fields its action sends and the ones the person sees. */
export interface KiotVietFormShape {
    readonly title: string
    readonly sent: ReadonlyArray<string>
    readonly seen: ReadonlyArray<string>
}

/** The forms by the action each sends. */
export const FORMS: Readonly<Record<string, KiotVietFormShape>> = {
    "add-customer": {
        title: "newCustomer",
        sent: ["name", "contactNumber", "address", "comments"],
        seen: ["name", "contactNumber", "address", "comments"],
    },
    "edit-customer": {
        title: "editCustomer",
        sent: ["customerId", "name", "contactNumber", "address", "comments"],
        seen: ["name", "contactNumber", "address", "comments"],
    },
    "change-price": { title: "editPrice", sent: ["productId", "basePrice"], seen: ["basePrice"] },
    "receive-stock": { title: "receiveStock", sent: ["branchId", "productId", "quantity"], seen: ["quantity"] },
}

/** What the app calls each field. */
export const LABELS: Readonly<Record<string, string>> = {
    name: "fullName",
    contactNumber: "phone",
    address: "address",
    comments: "note",
    basePrice: "newPrice",
    quantity: "quantity",
}

/** The fields that hold a number. */
export const NUMBERS: ReadonlySet<string> = new Set(["basePrice", "quantity"])
