import type { Metadata } from "next"
import { getTranslations } from "next-intl/server"
import type { ReactElement } from "react"
import { VENDORS, type VendorId } from "@/modules/config"
import { simMetadata } from "@/modules/metadata"
import { readPreview, readVendorCalls } from "@/modules/preview"
import type { PreviewScreenId } from "@/modules/types"
import { readVendorHeader } from "@/modules/workspace"
import { VendorPreviewPageBase } from "./component"

/** The document title of a vendor's preview. */
export const vendorPreviewMetadata = (vendor: VendorId): Metadata => simMetadata(VENDORS[vendor].name)

/** Which screen the address names. */
type VendorPreviewPageProps = { readonly screen: PreviewScreenId }

/** One screen of a vendor's preview: its phone, played as an invented person. */
export const VendorPreviewPage = async (props: VendorPreviewPageProps): Promise<ReactElement> => {
    const filling = await readPreview(props.screen)
    const calls = await readVendorCalls()
    const header = await readVendorHeader(filling.vendor)
    const t = await getTranslations("workbench.stage")
    return (
        <VendorPreviewPageBase
            props={{
                screen: props.screen,
                header,
                words: {
                    cast: t("cast"),
                    traffic: t("openTraffic"),
                    note: t(filling.vendor === "sepay" ? "note.money" : "note.plain"),
                },
                filling,
                calls,
            }}
        />
    )
}
