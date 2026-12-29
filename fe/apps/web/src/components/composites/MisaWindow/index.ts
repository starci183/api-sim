import type { DeskSkin } from "@/modules/types"
import { MisaConnect } from "./connect"
import { MisaDialog } from "./dialog"
import { MisaForm } from "./form"
import { MisaList } from "./list"
import { MisaRecord } from "./record"

/** The accounting web app of MISA AMIS, in a browser window: the accountant's own lists, vouchers and drawers. */
export const MISA_SKIN: DeskSkin = {
    frame: "window",
    screens: { list: MisaList, empty: MisaList, record: MisaRecord, form: MisaForm, dialog: MisaDialog },
    pages: { connect: MisaConnect },
}
