import type { ReactElement } from "react"
import type { VendorHeader } from "@/modules/types"
import { VendorSetupPageBase } from "./component"

/** The head of the vendor the route names. */
type VendorSetupPageProps = { readonly header: VendorHeader }

/** What one vendor is set to; the person plays on its previews. */
export const VendorSetupPage = (props: VendorSetupPageProps): ReactElement => (
    <VendorSetupPageBase props={props.header} />
)
