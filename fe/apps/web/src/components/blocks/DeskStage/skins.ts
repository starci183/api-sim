import { DynamicsConfirm } from "@/components/composites/DynamicsConfirm"
import { DynamicsPane } from "@/components/composites/DynamicsPane"
import { DynamicsPage } from "@/components/frames/DynamicsPage"
import type { VendorId } from "@/modules/config"
import { MisaConnect } from "@/components/composites/MisaConnect"
import { MisaDialog } from "@/components/composites/MisaDialog"
import { MisaForm } from "@/components/composites/MisaForm"
import { MisaPage } from "@/components/frames/MisaPage"
import type { DeskSkin } from "@/modules/types"

/** The vendor's own look of each desk that has one; without one the shared desk is drawn. */
export const DESK_SKINS: Readonly<Partial<Record<VendorId, DeskSkin>>> = {
    misa: {
        frame: "window",
        screens: { list: MisaPage, empty: MisaPage, record: MisaPage, form: MisaForm, dialog: MisaDialog },
        pages: { connect: MisaConnect },
    },
    dynamics365: {
        frame: "window",
        screens: {
            list: DynamicsPage,
            record: DynamicsPage,
            form: DynamicsPane,
            dialog: DynamicsConfirm,
            empty: DynamicsPage,
        },
    },
}
