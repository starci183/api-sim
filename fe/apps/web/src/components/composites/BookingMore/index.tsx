import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { BookingFoot, BookingOff, bookingSay, BookingScreen, BOOKING_UI } from "@/components/branches/BookingScreen"
import { BookingGlyphs } from "@/components/leaves/BookingGlyphs"
import { GlyphSvg } from "@/components/leaves/GlyphSvg"
import type { DeskSkinProps } from "@/modules/types"

type BookingMoreProps = DeskSkinProps

/** The menu: the guest reviews are reached from here. */
export const BookingMore = (props: BookingMoreProps): ReactElement => {
    const say = bookingSay(props.props.desk)
    const rows = [
        { id: "performance", glyph: "booking/chart" },
        { id: "availability", glyph: "booking/availability" },
        { id: "service", glyph: "booking/messages" },
    ] as const
    return (
        <Fragment reason="external: the simulated vendor's app">
            <BookingScreen
                title={say("more")}
                under={props.props.desk.organization}
                foot={<BookingFoot view={props.props} actions={props.on} current="more" />}
                body={
                    <>
                        <button type="button" className={BOOKING_UI.menu} onClick={() => props.on.openKind("reviews")}>
                            <GlyphSvg drawing={BookingGlyphs["booking/reviews"]} />
                            <span>{say("kinds.reviews")}</span>
                            <GlyphSvg drawing={BookingGlyphs["booking/forward"]} />
                        </button>
                        {rows.map((row) => (
                            <BookingOff
                                key={row.id}
                                label={say(row.id)}
                                notice={say("notPlayed")}
                                look="row"
                                glyph={row.glyph}
                            />
                        ))}
                    </>
                }
            />
        </Fragment>
    )
}
