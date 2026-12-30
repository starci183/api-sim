/** What KiotViet shows of a shop: the store name an app sends in `Retailer`, the branch, the logo and the address. */
import type { SimulationVendor } from "@modules/platform/simulation-vendor"
import type { KiotVietStore } from "./kiotviet.contracts"
import { kiotvietWords } from "./kiotviet-words.policy"

type Vendor = Required<SimulationVendor<KiotVietStore>>

/** The form of the account a shop has at KiotViet. */
export const KIOTVIET_ACCOUNT: Vendor["account"] = {
    shows: ["logo", "address"],
    fields: [
        {
            key: "retailer",
            pattern: /^[a-z0-9][a-z0-9-]{2,29}$/,
            refusal: "A store name is 3 to 30 lower-case letters, digits or hyphens.",
            initial: "tiemmau",
            initialElsewhere: { prefix: "cuahang", digits: 6 },
            identity: true,
        },
        {
            key: "branch",
            pattern: /^.{2,80}$/u,
            refusal: "A branch name is 2 to 80 characters.",
            initial: kiotvietWords("seed.branchMain"),
            initialElsewhere: () => kiotvietWords("seed.branchMain"),
        },
    ],
    sample: { address: kiotvietWords("seed.addressMain") },
}

/** Writes the shop's account into the store: its front, and the name and address of its first branch. */
export const kiotvietDress: Vendor["dress"] = (state, shop, place) => {
    const branch = place?.fields.branch ?? ""
    state.front = {
        name: place?.name ?? shop.name,
        logo: place?.logo ?? null,
        retailer: place?.fields.retailer ?? "",
        branch,
    }
    const [main, ...others] = state.branches
    if (!main) return
    const address = place?.address ?? ""
    state.branches = [{ ...main, name: branch || main.name, address: address || main.address }, ...others]
}
