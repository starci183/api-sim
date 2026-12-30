import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { BookingOff } from "@/components/leaves/BookingOff"
import { GlyphSvg } from "@/components/leaves/GlyphSvg"
import { BookingGlyphs } from "@/components/leaves/BookingGlyphs"
import { bookingData, bookingSay } from "@/modules/i18n"
import type { DeskSkinActions, DeskSkinView } from "@/modules/types"
import { BOOKING_UI } from "./classNames"

type BookingFootProps = {
    readonly view: DeskSkinView
    readonly actions: DeskSkinActions
    readonly current: "home" | "bookings" | "messages" | "more"
}

/** The five places at the foot of the hotel app; More counts the reviews that wait for an answer. */
export const BookingFoot = (props: BookingFootProps): ReactElement => {
    const say = bookingSay(props.view.desk)
    const waiting =
        bookingData(props.view.desk)?.reviews.filter((each) => each.words !== null && each.reply === null).length ?? 0
    const places = [
        { id: "home", glyph: "booking/home", open: () => props.actions.go("home") },
        { id: "bookings", glyph: "booking/bookings", open: () => props.actions.openKind("bookings") },
        { id: "availability", glyph: "booking/availability", open: null },
        { id: "messages", glyph: "booking/messages", open: () => props.actions.openKind("messages") },
        { id: "more", glyph: "booking/more", open: () => props.actions.go("more") },
    ] as const
    return (
        <Fragment reason="external: the simulated vendor's app">
            <nav className={BOOKING_UI.foot}>
                {places.map(({ id, glyph, open }) =>
                    open === null ? (
                        <BookingOff
                            key={id}
                            label={say(id)}
                            notice={say("notPlayed")}
                            look="footItem"
                            icon={<GlyphSvg drawing={BookingGlyphs[glyph]} />}
                        />
                    ) : (
                        <button
                            key={id}
                            type="button"
                            className={BOOKING_UI.footItem}
                            aria-current={props.current === id ? "page" : undefined}
                            onClick={open}
                        >
                            <GlyphSvg drawing={BookingGlyphs[glyph]} />
                            <span>{say(id)}</span>
                            {id === "more" && waiting > 0 ? <em className={BOOKING_UI.badge}>{waiting}</em> : null}
                        </button>
                    ),
                )}
            </nav>
        </Fragment>
    )
}
