import { AgodaHome } from "@/components/composites/AgodaHome"
import { AgodaList } from "@/components/composites/AgodaList"
import { AgodaMenu } from "@/components/composites/AgodaMenu"
import { AgodaRecord } from "@/components/composites/AgodaRecord"
import { DynamicsConfirm } from "@/components/composites/DynamicsConfirm"
import { DynamicsPane } from "@/components/composites/DynamicsPane"
import { DynamicsPage } from "@/components/frames/DynamicsPage"
import type { VendorId } from "@/modules/config"
import type { DeskSkin } from "@/modules/types"

/** The vendor's own look of each desk that has one; without one the shared desk is drawn. */
export const DESK_SKINS: Readonly<Partial<Record<VendorId, DeskSkin>>> = {
    agoda: {
        frame: "phone",
        screens: { list: AgodaList, record: AgodaRecord, form: AgodaList, dialog: AgodaRecord, empty: AgodaList },
        pages: { home: AgodaHome, menu: AgodaMenu },
        start: "home",
        motion: "push",
        asksFirst: (job) => job.id === "acknowledge",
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
