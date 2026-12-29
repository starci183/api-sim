import { z } from "zod"
import type { Shop, ShopChange, WorldReport } from "@/modules/types"
import { WEBHOOK_WAIT_MS } from "@/modules/config"
import { callSimulation } from "./client"
import { shop, shops, worldFile, worldReport } from "./shop-schemas"

const ignored = z.unknown()

/** `GET /_sim/shops`, or with `only` that one alone, so no answer tells of another shop. */
export const getShops = (only?: string): Promise<ReadonlyArray<Shop>> =>
    callSimulation({
        method: "GET",
        path: only === undefined ? "/shops" : `/shops?only=${encodeURIComponent(only)}`,
        answer: shops,
    })

/** `POST /_sim/shops`. */
export const postShop = (name: string): Promise<Shop> =>
    callSimulation({ method: "POST", path: "/shops", body: { name }, answer: shop })

/** `PATCH /_sim/shops/:id`: changes only the fields given. */
export const patchShop = (id: string, change: ShopChange): Promise<Shop> =>
    callSimulation({ method: "PATCH", path: `/shops/${encodeURIComponent(id)}`, body: change, answer: shop })

/** `DELETE /_sim/shops/:id`. */
export const deleteShop = (id: string): Promise<unknown> =>
    callSimulation({ method: "DELETE", path: `/shops/${encodeURIComponent(id)}`, answer: ignored })

/** `GET /_sim/world`; the keys and webhook addresses come only when asked for. */
export const getWorld = (withKeys: boolean): Promise<unknown> =>
    callSimulation({ method: "GET", path: withKeys ? "/world?keys=true" : "/world", answer: worldFile })

/** `POST /_sim/world?check=true`: reads a file and changes nothing. */
export const postWorldCheck = (file: unknown): Promise<WorldReport> =>
    callSimulation({ method: "POST", path: "/world?check=true", body: file, answer: worldReport })

/** `POST /_sim/world`: loads the file whole. */
export const postWorld = (file: unknown): Promise<WorldReport> =>
    callSimulation({ method: "POST", path: "/world", body: file, answer: worldReport, timeoutMs: WEBHOOK_WAIT_MS })
