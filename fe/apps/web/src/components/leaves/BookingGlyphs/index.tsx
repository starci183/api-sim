import type { GlyphDrawing } from "@/modules/types"

/** The names of the glyphs below. */
export type BookingGlyphName =
    | "booking/home"
    | "booking/bookings"
    | "booking/availability"
    | "booking/messages"
    | "booking/more"
    | "booking/bell"
    | "booking/chart"
    | "booking/calendar-check"
    | "booking/calendar-x"
    | "booking/calendar"
    | "booking/star"
    | "booking/arrive"
    | "booking/leave"
    | "booking/moon"
    | "booking/bed"
    | "booking/person"
    | "booking/chats"
    | "booking/back"
    | "booking/forward"
    | "booking/up"
    | "booking/share"
    | "booking/call"
    | "booking/plus"
    | "booking/template"
    | "booking/send"
    | "booking/list"
    | "booking/search"
    | "booking/dots"
    | "booking/reviews"

/** A line glyph in the 24 point box of the app. */
const line = (d: string): GlyphDrawing => ({ width: 24, height: 24, stroke: 1.6, shapes: <path d={d} /> })

const CALENDAR = "M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1ZM4 10h16M8 3v4M16 3v4"
const RING = (x: number): string => `M${x - 2.2} 12a2.2 2.2 0 1 0 4.4 0a2.2 2.2 0 1 0-4.4 0`

/** The glyphs of Booking.com's apps. */
export const BookingGlyphs: Readonly<Record<BookingGlyphName, GlyphDrawing>> = {
    "booking/home": line("M4 11l8-7 8 7v9h-5v-6H9v6H4z"),
    "booking/bookings": line(CALENDAR),
    "booking/availability": line(
        "M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1ZM8 12l3 3 5-6",
    ),
    "booking/messages": line("M4 5h16v11H9l-5 4z"),
    "booking/more": line(`${RING(5)}${RING(12)}${RING(19)}`),
    "booking/bell": line("M6 16v-5a6 6 0 0 1 12 0v5l2 2H4l2-2ZM10 21h4"),
    "booking/chart": line("M4 4v16h16M8 16v-5M12 16V8M16 16v-8"),
    "booking/calendar-check": line(`${CALENDAR}M9 15l2 2 4-4`),
    "booking/calendar-x": line(`${CALENDAR}M9.5 13l5 5M14.500 13l-5 5`),
    "booking/calendar": line(CALENDAR),
    "booking/star": line("M12 4l2.5 5 5.5.8-4 3.9 1 5.5-5-2.6-5 2.6 1-5.5-4-3.900 5.5-.8z"),
    "booking/arrive": line("M14 4h5v16h-5M4 12h11M11 8l4 4-4 4"),
    "booking/leave": line("M10 4H5v16h5M9 12h11M16 8l4 4-4 4"),
    "booking/moon": line("M20 14A8 8 0 1 1 10 4a7 7 0 0 0 10 10z"),
    "booking/bed": line("M3 18V7M3 14h18v4M3 11h18v3M7 11V9h5v2"),
    "booking/person": line("M8 8a4 4 0 1 0 8 0a4 4 0 1 0-8 0M4 21c1-5 15-5 16 0"),
    "booking/chats": line("M3 4h13v9H8l-5 4zM19 9h2v12l-4-3H9v-2"),
    "booking/back": line("M15 5l-7 7 7 7"),
    "booking/forward": line("M9 5l7 7-7 7"),
    "booking/up": line("M5 15l7-7 7 7"),
    "booking/share": line("M12 15V4M8 8l4-4 4 4M6 12H5v8h14v-8h-1"),
    "booking/call": line("M6 3h4l2 5-3 2a12 12 0 0 0 5 5l2-3 5 2v4a2 2 0 0 1-2 2C10 20 4 14 4 5a2 2 0 0 1 2-2z"),
    "booking/plus": line("M3 12a9 9 0 1 0 18 0a9 9 0 1 0-18 0M12 8v8M8 12h8"),
    "booking/template": line("M4 5h16v11H9l-5 4zM8 9h8M8 12h5"),
    "booking/send": line("M4 4l17 8-17 8 3-8zM7 12h14"),
    "booking/list": line("M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"),
    "booking/search": line("M5 11a6 6 0 1 0 12 0a6 6 0 1 0-12 0M16 16l4 4"),
    "booking/dots": line("M5 12h.01M12 12h.01M19 12h.01"),
    "booking/reviews": line("M4 5h16v11H9l-5 4zM12 8l1 2 2 .3-1.500 1.400.4 2-1.9-1-1.900 1 .4-2L9 10.300l2-.3z"),
}
