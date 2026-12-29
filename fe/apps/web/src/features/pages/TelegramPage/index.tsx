import type { Metadata } from "next"
import type { ReactElement } from "react"
import { VENDOR_NAMES } from "@/modules/config"
import { simMetadata } from "@/modules/metadata"
import { readVendorHeader, type VendorPageProps } from "@/modules/workspace"
import { TelegramPageBase } from "./component"

/** The document title of this page. */
export const telegramPageMetadata = (): Metadata => simMetadata(VENDOR_NAMES.telegram)

/** The Telegram workbench; `?tab=` opens its settings. */
export const TelegramPage = async (props: VendorPageProps): Promise<ReactElement> => (
    <TelegramPageBase props={await readVendorHeader("telegram", props.searchParams)} />
)
