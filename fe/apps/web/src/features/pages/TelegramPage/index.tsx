import type { Metadata } from "next"
import type { ReactElement } from "react"
import { VENDORS } from "@/modules/config"
import { simMetadata } from "@/modules/metadata"
import { readVendorHeader, type VendorPageProps } from "@/modules/workspace"
import { TelegramPageBase } from "./component"

/** The document title of this page. */
export const telegramPageMetadata = (): Metadata => simMetadata(VENDORS.telegram.name)

/** What Telegram is set to; the person plays on its preview. */
export const TelegramPage = async (props: VendorPageProps): Promise<ReactElement> => (
    <TelegramPageBase props={await readVendorHeader("telegram", props.searchParams)} />
)
