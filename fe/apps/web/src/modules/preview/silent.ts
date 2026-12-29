import "server-only"
import { getTranslations } from "next-intl/server"
import type { VendorId } from "@/modules/config"
import type { PreviewFilling } from "@/modules/types"

/** One call of the app: its method, the start of its path and the message that names it. */
type CallRoute = readonly [method: string, path: string, name: string]

/** A preview with one screen and nothing to send with one press: only the names of the app's calls stand beside it. */
export const readSilentPreview = async (
    vendor: VendorId,
    routes: ReadonlyArray<CallRoute>,
): Promise<PreviewFilling> => {
    const calls = await getTranslations(`workbench.calls.${vendor}`)
    return {
        vendor,
        screens: null,
        quick: [],
        calls: routes.map(([method, path, name]) => ({ method, path, label: calls(name) })),
    }
}
