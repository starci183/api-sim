import type { Metadata } from "next"
import type { ReactElement } from "react"
import { VENDORS } from "@/modules/config"
import { simMetadata } from "@/modules/metadata"
import { readVendorHeader, type VendorPageProps } from "@/modules/workspace"
import { TripPageBase } from "./component"

/** The document title of this page. */
export const tripPageMetadata = (): Metadata => simMetadata(VENDORS.trip.name)

/** The Trip.com workbench; `?tab=` opens its settings. */
export const TripPage = async (props: VendorPageProps): Promise<ReactElement> => (
    <TripPageBase props={await readVendorHeader("trip", props.searchParams)} />
)
