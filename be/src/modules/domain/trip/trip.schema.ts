import { z } from "zod"

const ID_MAX = 200
const TEXT_BYTES = 5120
const ACCOUNTS_MAX = 100
const AUDITS_MAX = 100
const REPORTS_MAX = 100
const URL_MAX = 2000
const TEXT_READ = 20_000
const NIGHTS_MAX = 30

const id = z.string().min(1).max(ID_MAX)

/** A schema that reads a `T`. */
export type TripReader<T> = z.ZodType<T>

/** The chat group and hotel a call names. */
export interface TripChatRef {
    /** The hotel. */
    readonly hotelCode: string
    /** The group. */
    readonly chatGroupId: string
}

/** Who sends a hotel message. */
export interface TripSenderBody {
    /** The account that answers. */
    readonly accountName: string
}

/** The content of a message: the fields of a text, a picture or a card. */
export interface TripContentBody {
    /** The words of a text. */
    readonly text?: string | undefined
    /** The picture or the card's link. */
    readonly url?: string | undefined
    /** The small picture. */
    readonly thumbUrl?: string | undefined
    /** Width of the picture. */
    readonly width?: number | undefined
    /** Height of the picture. */
    readonly height?: number | undefined
    /** The title of a card. */
    readonly title?: string | undefined
    /** The description of a card. */
    readonly desc?: string | undefined
    /** The picture of a card. */
    readonly avatar?: string | undefined
    /** The mobile link of a card. */
    readonly h5Url?: string | undefined
    /** The kind of card. */
    readonly type?: string | number | undefined
}

/** What a hotel message carries. */
export interface TripInstantMessage {
    /** 0 text, 1 image, 2 card. */
    readonly type: 0 | 1 | 2
    /** The content of that kind. */
    readonly content: TripContentBody
}

/** The body of `sendHotelInstantMessage`. */
export interface TripSendBody {
    /** The language. */
    readonly languageCode: string
    /** Where it goes. */
    readonly chatGroup: TripChatRef
    /** Who sends. */
    readonly sender: TripSenderBody
    /** What. */
    readonly instantMessage: TripInstantMessage
}

const messageType = z.union([z.literal(0), z.literal(1), z.literal(2)])

const address = z.string().max(URL_MAX).optional()
const side = z.number().int().min(0).optional()

const content = z.object({
    // the 5 KB of a text is judged in bytes by the call
    text: z.string().max(TEXT_READ).optional(),
    url: address,
    thumbUrl: address,
    width: side,
    height: side,
    title: z.string().max(ID_MAX).optional(),
    desc: z.string().max(URL_MAX).optional(),
    avatar: address,
    h5Url: address,
    type: z.union([z.string().max(ID_MAX), z.number().int()]).optional(),
})

/** The body of `sendHotelInstantMessage`. */
export const tripSendSchema: TripReader<TripSendBody> = z.object({
    languageCode: id,
    chatGroup: z.object({ hotelCode: id, chatGroupId: id }),
    sender: z.object({ accountName: id }),
    instantMessage: z.object({ type: messageType, content }),
})

/** Where a new chat group is asked. */
export interface TripNewGroup {
    /** The hotel. */
    readonly hotelCode: string
    /** The booking. */
    readonly reservationId: string
}

/** The body of `createImChatGroup`. */
export interface TripCreateGroupBody {
    /** The language. */
    readonly languageCode: string
    /** For which booking. */
    readonly chatGroup: TripNewGroup
    /** Who opens it. */
    readonly sender: TripSenderBody
}

/** The body of `createImChatGroup`. */
export const tripCreateGroupSchema: TripReader<TripCreateGroupBody> = z.object({
    languageCode: id,
    chatGroup: z.object({ hotelCode: id, reservationId: z.coerce.string().min(1).max(ID_MAX) }),
    sender: z.object({ accountName: id, role: z.literal("HotelCustomerService") }),
})

/** One account to bind or unbind. */
export interface TripAccountBody {
    /** The hotel. */
    readonly hotelCode: string
    /** The account name. */
    readonly accountName: string
    /** 1 property, 2 management company. */
    readonly accountType: 1 | 2
}

/** The body of `setHotelImAccounts`. */
export interface TripAccountsBody {
    /** The language. */
    readonly languageCode: string
    /** 0 add, 1 delete. */
    readonly operationType: 0 | 1
    /** At most 10 are taken. */
    readonly accounts: ReadonlyArray<TripAccountBody>
}

/** The body of `setHotelImAccounts`. */
export const tripAccountsSchema: TripReader<TripAccountsBody> = z.object({
    languageCode: id,
    operationType: z.union([z.literal(0), z.literal(1)]),
    accounts: z
        .array(z.object({ hotelCode: id, accountName: id, accountType: z.union([z.literal(1), z.literal(2)]) }))
        .min(1)
        .max(ACCOUNTS_MAX),
})

/** One report of a booking. */
export interface TripReport {
    /** Trip's booking id. */
    readonly tripReservationId: number | string
    /** Where the booking stands. */
    readonly reservationStatus: "Reserved" | "Failed" | "Cancelled"
    /** 1 new, 2 cancel. */
    readonly requestType?: 1 | 2 | undefined
    /** The hotel's booking number. */
    readonly supplierReservationId?: string | undefined
    /** The confirmation number. */
    readonly hotelConfirmationNo?: string | undefined
}

/** The body of `reservationInfoNotify`. */
export interface TripReportsBody {
    /** The language. */
    readonly languageCode: string
    /** The reports. */
    readonly reservations: ReadonlyArray<TripReport>
}

const reservationId = z.union([z.number().int(), z.string().min(1).max(ID_MAX)])

/** The body of `reservationInfoNotify`. */
export const tripReportsSchema: TripReader<TripReportsBody> = z.object({
    languageCode: id,
    reservations: z
        .array(
            z.object({
                tripReservationId: reservationId,
                reservationStatus: z.enum(["Reserved", "Failed", "Cancelled"]),
                requestType: z.union([z.literal(1), z.literal(2)]).optional(),
                supplierReservationId: z.string().max(ID_MAX).optional(),
                hotelConfirmationNo: z.string().max(ID_MAX).optional(),
                // required by the page; the simulator reads no price from it
                bookDetails: z.object({ checkin: id.optional(), checkout: id.optional() }),
            }),
        )
        .min(1)
        .max(REPORTS_MAX),
})

/** One check-in report. */
export interface TripAudit {
    /** Trip's booking id. */
    readonly tripReservationId: number | string
    /** The confirmation number. */
    readonly hotelConfirmationNo: string
    /** Cancelled, no-show, in house or checked out. */
    readonly auditType: "X" | "N" | "I" | "O"
    /** As booked. */
    readonly estimatedArrivalDate: string
    /** As booked. */
    readonly estimatedDepartureDate: string
    /** The room. */
    readonly roomNo?: string | undefined
    /** When the guest arrived. */
    readonly realArrivalTime?: string | undefined
}

/** The body of `bookingAuditNotify`. */
export interface TripAuditsBody {
    /** The language. */
    readonly languageCode: string
    /** At most 5 are taken. */
    readonly bookingAuditInfos: ReadonlyArray<TripAudit>
}

/** The body of `bookingAuditNotify`. */
export const tripAuditsSchema: TripReader<TripAuditsBody> = z.object({
    languageCode: id,
    bookingAuditInfos: z
        .array(
            z.object({
                tripReservationId: reservationId,
                hotelConfirmationNo: id,
                auditType: z.enum(["X", "N", "I", "O"]),
                estimatedArrivalDate: id,
                estimatedDepartureDate: id,
                clientName: id,
                auditTime: id,
                roomNo: z.string().max(ID_MAX).optional(),
                realArrivalTime: z.string().max(ID_MAX).optional(),
            }),
        )
        .min(1)
        .max(AUDITS_MAX),
})

/** The read body of `book`. */
export interface TripBookBody {
    /** Who books. */
    readonly profileId: string
    /** The room kind. */
    readonly roomTypeCode?: string | undefined
    /** Nights. */
    readonly nights?: number | undefined
    /** Rooms. */
    readonly rooms?: number | undefined
    /** Adults in each room. */
    readonly adults?: number | undefined
    /** Words to the hotel. */
    readonly remark?: string | undefined
}

const nights = z.number().int().min(1).max(NIGHTS_MAX)
const rooms = z.number().int().min(1).max(5)

/** The body of `book`. */
export const tripBookSchema: TripReader<TripBookBody> = z.strictObject({
    profileId: id.meta({ description: "The traveller who books.", "x-sim-source": "profiles" }),
    roomTypeCode: z.enum(["DLX", "TWN"]).optional().meta({ description: "The room.", default: "DLX" }),
    nights: nights.optional().meta({ description: "How many nights, from two weeks ahead.", default: 2 }),
    rooms: rooms.optional().meta({ description: "How many rooms.", default: 1 }),
    adults: z.number().int().min(1).max(4).optional().meta({ description: "Adults per room.", default: 2 }),
    remark: z.string().max(500).optional().meta({ description: "What the guest asks of the hotel." }),
})

/** Which booking a traveller means. */
export interface TripWhichBody {
    /** The booking; the traveller's newest when absent. */
    readonly reservationId?: string | undefined
    /** The traveller. */
    readonly profileId?: string | undefined
}

const which = z.strictObject({
    reservationId: id.optional().meta({ description: "The booking.", "x-sim-source": "bookings.tripReservationId" }),
    profileId: id
        .optional()
        .meta({ description: "The traveller, whose newest booking is meant.", "x-sim-source": "profiles" }),
})

/** The read body of `change`. */
export interface TripChangeBody extends TripWhichBody {
    /** True when the price changes. */
    readonly hard?: boolean | undefined
    /** Nights. */
    readonly nights?: number | undefined
    /** Words to the hotel. */
    readonly remark?: string | undefined
}

/** The body of `change`. */
export const tripChangeSchema: TripReader<TripChangeBody> = which.extend({
    hard: z.boolean().optional().meta({ description: "True changes the nights and so the price.", default: false }),
    nights: nights.optional().meta({ description: "With hard: the new number of nights." }),
    remark: z.string().max(500).optional().meta({ description: "What the guest asks of the hotel." }),
})

/** The read body of `cancel`. */
export interface TripCancelBody extends TripWhichBody {
    /** What the guest pays for cancelling, whole VND. */
    readonly penalty?: number | undefined
    /** True for a cancel outside the policy. */
    readonly outsidePolicy?: boolean | undefined
}

/** The body of `cancel`. */
export const tripCancelSchema: TripReader<TripCancelBody> = which.extend({
    penalty: z.number().int().min(0).optional().meta({ description: "The penalty in VND.", default: 0 }),
    outsidePolicy: z.boolean().optional().meta({ description: "Customer service cancels outside the policy." }),
})

/** The read body of `repeat`. */
export interface TripRepeatBody {
    /** Which booking. */
    readonly reservationId: string
}

/** The body of `repeat`. */
export const tripRepeatSchema: TripReader<TripRepeatBody> = z.strictObject({
    reservationId: id.meta({ description: "The booking.", "x-sim-source": "bookings.tripReservationId" }),
})

/** The read body of `confirm`. */
export interface TripConfirmBody {
    /** Which booking. */
    readonly reservationId: string
    /** The hotel's own confirmation number. */
    readonly confirmationNo: string
}

/** The body of `confirm`. */
export const tripConfirmSchema: TripReader<TripConfirmBody> = z.strictObject({
    reservationId: id.meta({ description: "The booking.", "x-sim-source": "bookings.tripReservationId" }),
    confirmationNo: id.meta({ description: "The hotel's confirmation number." }),
})

/** The read body of `messages`. */
export interface TripMessageBody {
    /** Who writes. */
    readonly profileId: string
    /** The words. */
    readonly text?: string | undefined
    /** A booking the chat is about. */
    readonly reservationId?: string | undefined
}

/** The body of `messages`. */
export const tripMessageSchema: TripReader<TripMessageBody> = z.strictObject({
    profileId: id.meta({ description: "The traveller who writes.", "x-sim-source": "profiles" }),
    text: z
        .string()
        .max(TEXT_BYTES)
        .optional()
        .meta({ description: "The words, at most 5 KB; a sample sentence when absent." }),
    reservationId: z
        .string()
        .max(ID_MAX)
        .optional()
        .meta({ description: "A booking the chat is about.", "x-sim-source": "bookings.tripReservationId" }),
})

/** The read body of `close-chat`. */
export interface TripCloseBody {
    /** Which chat. */
    readonly chatGroupId: string
}

/** The body of `close-chat`. */
export const tripCloseSchema: TripReader<TripCloseBody> = z.strictObject({
    chatGroupId: id.meta({ description: "The chat.", "x-sim-source": "chats.chatGroupId" }),
})
