import type { SimulationShop } from "./shop.contracts"
import type { SimulationVendor } from "./simulation.contracts"

const MARK = ":"

/** The key of a connection: the shop, and which part of it when the vendor connects parts of a shop apart. */
export const connectionId = (shopId: string, part: string): string => (part === "" ? shopId : `${shopId}${MARK}${part}`)

/** The shop a connection belongs to. */
export const shopOfConnection = (connection: string): string => connection.split(MARK, 1)[0] ?? ""

/** The part of the shop a connection stands for; empty for its first. */
export const partOfConnection = (connection: string): string =>
    connection.slice(shopOfConnection(connection).length + MARK.length)

/** The parts a shop has at a vendor, the first one first. */
export const partsOf = (vendor: SimulationVendor, shop: SimulationShop): ReadonlyArray<string> =>
    vendor.parts?.(shop) ?? [""]

/** Who queued work on the simulated clock belongs to. */
export const clockOwner = (vendorId: string, connection: string): string => `${vendorId}/${connection}`
