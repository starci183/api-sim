import { BookingDialog } from "@/components/composites/BookingDialog"
import { BookingForm } from "@/components/composites/BookingForm"
import { BookingGuest } from "@/components/composites/BookingGuest"
import { BookingHome } from "@/components/composites/BookingHome"
import { BookingList } from "@/components/composites/BookingList"
import { BookingMore } from "@/components/composites/BookingMore"
import { BookingRecord } from "@/components/composites/BookingRecord"
import { DynamicsConfirm } from "@/components/composites/DynamicsConfirm"
import { DynamicsPane } from "@/components/composites/DynamicsPane"
import { DynamicsPage } from "@/components/frames/DynamicsPage"
import { TravelokaDeskPage } from "@/components/frames/TravelokaDeskPage"
import { TripDeskPage } from "@/components/frames/TripDeskPage"
import { TripDeskRecord } from "@/components/frames/TripDeskRecord"
import type { VendorId } from "@/modules/config"
import type { DeskSkin } from "@/modules/types"

/** The vendor's own look of each desk that has one; without one the shared desk is drawn. */
export const DESK_SKINS: Readonly<Partial<Record<VendorId, DeskSkin>>> = {
    booking: {
        frame: "phone",
        screens: {
            list: BookingList,
            record: BookingRecord,
            form: BookingForm,
            dialog: BookingDialog,
            empty: BookingList,
        },
        pages: { home: BookingHome, more: BookingMore, guest: BookingGuest },
        start: "home",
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
    trip: {
        frame: "phone",
        start: "home",
        motion: "push",
        pages: { home: TripDeskPage },
        screens: {
            list: TripDeskPage,
            record: TripDeskRecord,
            form: TripDeskRecord,
            dialog: TripDeskRecord,
            empty: TripDeskPage,
        },
    },
    traveloka: {
        frame: "phone",
        start: "home",
        motion: "push",
        pages: { home: TravelokaDeskPage, "home-out": TravelokaDeskPage },
        // nobody at the hotel answers a booking in TERA, so no screen asks for input or for a yes
        screens: {
            list: TravelokaDeskPage,
            record: TravelokaDeskPage,
            form: TravelokaDeskPage,
            dialog: TravelokaDeskPage,
            empty: TravelokaDeskPage,
        },
    },
}
