import "server-only"
import { getTranslations } from "next-intl/server"
import type { PreviewFilling } from "@/modules/types"
import { phoneDeskPreview } from "./phone-desk"

/** What stands beside the records of the Expedia property: the calls a connected app makes. */
export const readExpediaPreview = async (): Promise<PreviewFilling> => {
    const calls = await getTranslations("workbench.calls.expedia")
    const quick = await getTranslations("workbench.quick.expedia")
    return phoneDeskPreview("expedia", quick("book"), [
        { method: "POST", path: "/identity/oauth2/v3/token", label: calls("token") },
        { method: "POST", path: "/supply/lodging/graphql", label: calls("graphql") },
    ])
}
