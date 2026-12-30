import type { BadgeTone } from "@starci/grammar/common"
import type { AGODA_ICONS } from "@/modules/config"

/** One line said in the thread of a booking. */
export interface AgodaStateMessage {
    readonly id: string
    /** `guest`, `property` or `agoda`. */
    readonly sender: string
    readonly content: string
    /** ISO instant. */
    readonly at: string
}

/** One booking the hotel holds. */
export interface AgodaStateBooking {
    readonly id: string
    readonly createdAt: string
    /** `ConfirmBooking`, `AmendBooking` or `CancelBooking`. */
    readonly status: string
    /** 1 once the hotel acknowledged it. */
    readonly acknowledge: number
    /** `YYYY-MM-DD`. */
    readonly arrival: string
    /** `YYYY-MM-DD`. */
    readonly departure: string
    readonly adults: number
    readonly profileId: string
    readonly guestName: string
    readonly nightly: number
    readonly currency: string
}

/** How many messages each side has not read. */
export interface AgodaStateUnread {
    readonly property: number
}

/** The thread of one booking. */
export interface AgodaStateThread {
    readonly id: string
    readonly bookingId: string
    readonly unread: AgodaStateUnread
    readonly messages: ReadonlyArray<AgodaStateMessage>
}

/** What Agoda holds of the property of one shop. */
export interface AgodaStateData {
    readonly propertyName: string
    readonly propertyId: string
    /** The id of the kept photo, or null. */
    readonly propertyLogo: string | null
    readonly propertyAddress: string
    /** The newest first. */
    readonly bookings: ReadonlyArray<AgodaStateBooking>
    readonly conversations: ReadonlyArray<AgodaStateThread>
}

/** A word beside a value. */
export interface AgodaViewPair {
    readonly id: string
    readonly label: string
    readonly value: string
}

/** An entry with its icon, by the icon's name. */
export interface AgodaViewIcon {
    readonly id: string
    readonly label: string
    readonly value: keyof typeof AGODA_ICONS
}

/** The words of the tab bar. */
export interface AgodaViewTabs {
    readonly home: string
    readonly calendar: string
    readonly bookings: string
    readonly messages: string
    readonly menu: string
}

/** The words of the controls every screen of the app shares. */
export interface AgodaViewBar {
    readonly name: string
    /** The address of the property's photo, or null. */
    readonly photo: string | null
    readonly menu: string
    readonly back: string
    readonly notHere: string
    readonly initials: string
    readonly tabs: AgodaViewTabs
    /** Conversations with something unread. */
    readonly unread: number
}

/** The first screen. */
export interface AgodaViewHome {
    readonly hello: string
    readonly sales: string
    readonly period: string
    readonly figures: ReadonlyArray<AgodaViewPair>
    readonly reservations: string
    readonly counts: ReadonlyArray<AgodaViewPair>
    readonly messages: string
    readonly unread: string
}

/** The search block over the reservations; its pills are not played. */
export interface AgodaViewSearch {
    readonly title: string
    readonly field: string
    readonly dates: string
    readonly button: string
    /** The days of arrival held, written as the page writes dates; the first one is none chosen. */
    readonly days: ReadonlyArray<AgodaViewPair>
    /** The statuses to choose from, the first one all of them; the id is the status a card carries. */
    readonly statuses: ReadonlyArray<AgodaViewPair>
    readonly filters: ReadonlyArray<AgodaViewIcon>
}

/** What a reservation is found by. */
export interface AgodaViewFind {
    readonly text: string
    /** `YYYY-MM-DD`. */
    readonly arrival: string
    readonly status: string
}

/** One reservation in the list. */
export interface AgodaViewBooking {
    readonly id: string
    readonly status: string
    readonly tone: BadgeTone
    readonly guest: string
    /** The grey lines under the guest, each with a key of its own. */
    readonly lines: ReadonlyArray<AgodaViewPair>
    /** Empty while the booking has no message. */
    readonly threadId: string
    readonly details: string
    /** What the search of the screen reads: guest and number in small letters, the day of arrival, the status. */
    readonly find: AgodaViewFind
}

/** One part of a reservation's record. */
export interface AgodaViewGroup {
    readonly id: string
    readonly title: string
    readonly pairs: ReadonlyArray<AgodaViewPair>
}

/** The record of one reservation. */
export interface AgodaViewRecord {
    readonly id: string
    readonly status: string
    readonly tone: BadgeTone
    readonly guest: string
    readonly number: string
    /** Empty while the booking has no thread. */
    readonly threadId: string
    readonly groups: ReadonlyArray<AgodaViewGroup>
}

/** The words of a reservation's record and of the sheet that acknowledges it. */
export interface AgodaViewRecordWords {
    readonly title: string
    readonly contact: string
    readonly pending: string
    readonly acknowledged: string
    readonly sheetTitle: string
    readonly sheetAsk: string
    readonly sheetField: string
    readonly sheetClose: string
    readonly sheetApply: string
}

/** One thread in the list of guest messages. */
export interface AgodaViewThreadRow {
    readonly id: string
    readonly initials: string
    readonly name: string
    readonly when: string
    readonly preview: string
    readonly stay: string
    readonly isUnread: boolean
}

/** One message of a thread. */
export interface AgodaViewTurn {
    readonly id: string
    readonly sender: string
    /** The property's name over its own messages; empty otherwise. */
    readonly author: string
    readonly text: string
    readonly time: string
}

/** One conversation. */
export interface AgodaViewThread {
    readonly id: string
    readonly bookingId: string
    readonly name: string
    readonly sub: string
    readonly turns: ReadonlyArray<AgodaViewTurn>
}

/** The words under a thread. */
export interface AgodaViewComposer {
    readonly field: string
    readonly send: string
}

/** The menu. */
export interface AgodaViewMenu {
    readonly title: string
    readonly active: string
    readonly number: string
    readonly address: string
    readonly manage: string
    readonly account: string
    readonly links: ReadonlyArray<AgodaViewIcon>
    readonly off: ReadonlyArray<AgodaViewIcon>
}

/** Every screen of Agoda's hotel app, in its own words. */
export interface AgodaView {
    readonly bar: AgodaViewBar
    readonly home: AgodaViewHome
    readonly search: AgodaViewSearch
    readonly bookings: ReadonlyArray<AgodaViewBooking>
    readonly records: ReadonlyArray<AgodaViewRecord>
    readonly recordWords: AgodaViewRecordWords
    readonly messagesTitle: string
    readonly threadRows: ReadonlyArray<AgodaViewThreadRow>
    readonly threads: ReadonlyArray<AgodaViewThread>
    readonly composer: AgodaViewComposer
    readonly menu: AgodaViewMenu
}

/** What a list is drawn from. */
export type AgodaRowsProps = {
    readonly view: AgodaView
    readonly fresh: ReadonlyArray<string>
    readonly open: (id: string) => void
}

/** The reservations also lead to their threads. */
export type AgodaBookingsProps = AgodaRowsProps & { readonly openThread: (id: string) => void }
