import { EmptyNotice, Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { AgodaHome } from "@/components/composites/AgodaHome"
import { AgodaList } from "@/components/composites/AgodaList"
import { AgodaMenu } from "@/components/composites/AgodaMenu"
import { AgodaRecord } from "@/components/composites/AgodaRecord"
import { ExpediaDeskSheet } from "@/components/composites/ExpediaDeskSheet"
import { ExpediaDeskPage } from "@/components/frames/ExpediaDeskPage"
import { TravelokaDeskPage } from "@/components/frames/TravelokaDeskPage"
import { TripDeskPage } from "@/components/frames/TripDeskPage"
import { TripDeskRecord } from "@/components/frames/TripDeskRecord"
import { MisaConnect } from "@/components/composites/MisaConnect"
import { MisaDialog } from "@/components/composites/MisaDialog"
import { MisaForm } from "@/components/composites/MisaForm"
import { MisaPage } from "@/components/frames/MisaPage"
import { KiotVietDialog } from "@/components/composites/KiotVietDialog"
import { KiotVietEmpty } from "@/components/composites/KiotVietEmpty"
import { KiotVietForm } from "@/components/composites/KiotVietForm"
import { KiotVietList } from "@/components/frames/KiotVietList"
import { KiotVietMenu } from "@/components/composites/KiotVietMenu"
import { KiotVietOverview } from "@/components/composites/KiotVietOverview"
import { KiotVietRecord } from "@/components/frames/KiotVietRecord"
import { KiotVietSale } from "@/components/frames/KiotVietSale"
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
import { BookingDialog } from "@/components/composites/BookingDialog"
import { BookingForm } from "@/components/composites/BookingForm"
import { BookingGuest } from "@/components/composites/BookingGuest"
import { BookingHome } from "@/components/composites/BookingHome"
import { BookingMore } from "@/components/composites/BookingMore"
import { DynamicsConfirm } from "@/components/composites/DynamicsConfirm"
import { DynamicsPane } from "@/components/composites/DynamicsPane"
import { DynamicsPage } from "@/components/frames/DynamicsPage"
import { BookingList } from "@/components/frames/BookingList"
import { BookingRecord } from "@/components/frames/BookingRecord"
import { BrowserWindow } from "@/components/frames/BrowserWindow"
import { DeskShapeBox } from "@/components/frames/DeskShapeBox"
import { DeskMotion } from "@/components/frames/DeskMotion"
import { IosPhone } from "@/components/frames/IosPhone"
import type { VendorId } from "@/modules/config"
import type { DeskShape, DeskSkin, DeskSkinActions, DeskSkinScreen, DeskSkinView, PhoneScreen } from "@/modules/types"
import "./misa-window.fragment.css"
import "./agoda-app.fragment.css"
import "./kiotviet-app.fragment.css"
import "./booking-app.fragment.css"
import "./dynamics.fragment.css"
import "./site-exp-desk.fragment.css"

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
    misa: {
        frame: "window",
        screens: { list: MisaPage, empty: MisaPage, record: MisaPage, form: MisaForm, dialog: MisaDialog },
        pages: { connect: MisaConnect },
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
    expedia: {
        frame: "phone",
        start: "home",
        motion: "push",
        pages: { home: ExpediaDeskPage },
        screens: {
            list: ExpediaDeskPage,
            record: ExpediaDeskPage,
            empty: ExpediaDeskPage,
            form: ExpediaDeskSheet,
            dialog: ExpediaDeskSheet,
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
    agoda: {
        frame: "phone",
        screens: { list: AgodaList, record: AgodaRecord, form: AgodaList, dialog: AgodaRecord, empty: AgodaList },
        pages: { home: AgodaHome, menu: AgodaMenu },
        start: "home",
        motion: "push",
        asksFirst: (job) => job.id === "acknowledge",
    },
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
}

/** The skin, the screen it stands on, and what the screen is given. */
export interface DeskStageView {
    /** How a window skin stands now; a phone skin always stands in the phone. */
    readonly shape: DeskShape
    /** Undefined for a vendor without one. */
    readonly skin: DeskSkin | undefined
    /** True while the simulated vendor does not answer: nothing stands there. */
    readonly isDown: boolean
    readonly screen: DeskSkinScreen
    /** Null while the records are read, and when they could not be. */
    readonly view: DeskSkinView | null
    /** What stands in the frame then. */
    readonly notice: string
    /** Changes whenever another screen comes in; null before the first move. */
    readonly moveKey: string | null
    /** What the phone shows round the app. */
    readonly phone: PhoneScreen
}

/** Props for {@link DeskStageBase}. */
export type DeskStageBaseProps = { readonly props: DeskStageView; readonly on: DeskSkinActions }

/** One screen of a vendor's own look, in its frame. */
export const DeskStageBase = (props: DeskStageBaseProps): ReactElement | null => {
    const { skin, isDown, screen, view, notice, phone, moveKey, shape } = props.props
    if (isDown || skin === undefined) return null
    // a form and a dialog come over the screen that was there; a page of the skin stands in front of the records
    const isOver = screen === "form" || screen === "dialog"
    const Screen = (isOver ? undefined : skin.pages?.[view?.page ?? ""]) ?? skin.screens[screen]
    const Under = skin.screens[view?.row === null ? "list" : "record"]
    const app =
        view === null ? (
            <EmptyNotice message={notice} />
        ) : (
            <Fragment reason="external: the simulated vendor's app">
                {isOver ? <Under props={view} on={props.on} /> : null}
                <DeskMotion key={moveKey} isOver={isOver} motion={moveKey === null ? undefined : skin.motion}>
                    <Screen props={view} on={props.on} />
                </DeskMotion>
            </Fragment>
        )
    const cased = (
        <IosPhone screen={phone} tone="light">
            {app}
        </IosPhone>
    )
    // "cased" is the screen in the phone's case; the box round it tells the stage's style sheet what stands there
    const inWindow: Readonly<Record<DeskShape, ReactElement>> = {
        window: <BrowserWindow address={view?.desk.address ?? ""}>{app}</BrowserWindow>,
        phone: cased,
        bare: app,
    }
    const stood = skin.frame === "window" ? inWindow[shape] : cased
    return <DeskShapeBox shape={shape}>{stood}</DeskShapeBox>
}
