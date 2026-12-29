import type { Metadata } from "next"
import type { ReactElement } from "react"
import { VENDORS } from "@/modules/config"
import { simMetadata } from "@/modules/metadata"
import { readVendorHeader, type VendorPageProps } from "@/modules/workspace"
import { BookingPageBase } from "./component"

/** The document title of this page. */
export const bookingPageMetadata = (): Metadata => simMetadata(VENDORS.booking.name)

/** The Booking.com workbench; `?tab=` opens its settings. */
export const BookingPage = async (props: VendorPageProps): Promise<ReactElement> => (
    <BookingPageBase props={await readVendorHeader("booking", props.searchParams)} />
)
