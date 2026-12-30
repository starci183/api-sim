import { HaravanDialog } from "@/components/composites/HaravanDialog"
import { HaravanForm } from "@/components/composites/HaravanForm"
import { HaravanList } from "@/components/composites/HaravanList"
import { HaravanRecord } from "@/components/composites/HaravanRecord"
import { SapoDialog } from "@/components/composites/SapoDialog"
import { SapoForm } from "@/components/composites/SapoForm"
import { SapoHome } from "@/components/composites/SapoHome"
import { SapoHubMore, SapoHubOrders } from "@/components/composites/SapoHub"
import { SapoList } from "@/components/composites/SapoList"
import { SapoPos } from "@/components/composites/SapoPos"
import { SapoRecord } from "@/components/composites/SapoRecord"
import { DynamicsConfirm } from "@/components/composites/DynamicsConfirm"
import { DynamicsPane } from "@/components/composites/DynamicsPane"
import { DynamicsPage } from "@/components/frames/DynamicsPage"
import type { VendorId } from "@/modules/config"
import type { DeskSkin } from "@/modules/types"

/** The vendor's own look of each desk that has one; without one the shared desk is drawn. */
export const DESK_SKINS: Readonly<Partial<Record<VendorId, DeskSkin>>> = {
    haravan: {
        frame: "window",
        screens: {
            list: HaravanList,
            record: HaravanRecord,
            form: HaravanForm,
            dialog: HaravanDialog,
            empty: HaravanList,
        },
        asksFirst: (job) => ["confirm", "payment", "ship", "cancel", "refund"].includes(job.id),
    },
    sapo: {
        frame: "phone",
        screens: { list: SapoList, record: SapoRecord, form: SapoForm, dialog: SapoDialog, empty: SapoList },
        pages: { overview: SapoHome, orders: SapoHubOrders, more: SapoHubMore, pos: SapoPos },
        start: "overview",
        motion: "push",
        asksFirst: (job) => ["payment", "cancel", "refund"].includes(job.id),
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
