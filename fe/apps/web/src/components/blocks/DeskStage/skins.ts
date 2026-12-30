import { KiotVietDialog } from "@/components/composites/KiotVietDialog"
import { KiotVietEmpty } from "@/components/composites/KiotVietEmpty"
import { KiotVietForm } from "@/components/composites/KiotVietForm"
import { KiotVietList } from "@/components/frames/KiotVietList"
import { KiotVietMenu } from "@/components/composites/KiotVietMenu"
import { KiotVietOverview } from "@/components/composites/KiotVietOverview"
import { KiotVietRecord } from "@/components/frames/KiotVietRecord"
import { KiotVietSale } from "@/components/frames/KiotVietSale"
import { DynamicsConfirm } from "@/components/composites/DynamicsConfirm"
import { DynamicsPane } from "@/components/composites/DynamicsPane"
import { DynamicsPage } from "@/components/frames/DynamicsPage"
import type { VendorId } from "@/modules/config"
import type { DeskSkin } from "@/modules/types"

/** The vendor's own look of each desk that has one; without one the shared desk is drawn. */
export const DESK_SKINS: Readonly<Partial<Record<VendorId, DeskSkin>>> = {
    kiotviet: {
        frame: "phone",
        screens: {
            list: KiotVietList,
            record: KiotVietRecord,
            form: KiotVietForm,
            dialog: KiotVietDialog,
            empty: KiotVietEmpty,
        },
        pages: { overview: KiotVietOverview, menu: KiotVietMenu, sale: KiotVietSale },
        start: "overview",
        motion: "push",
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
