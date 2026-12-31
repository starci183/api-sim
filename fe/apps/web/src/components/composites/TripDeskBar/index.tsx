import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { HotelBarTab } from "@/components/branches/HotelBarTab"
import { HotelGlyph } from "@/components/leaves/HotelGlyph"
import { HotelUnplayed } from "@/components/leaves/HotelUnplayed"
import type { DeskSkinProps, TripDeskData } from "@/modules/types"

/** The place that is open. */
interface TripDeskBarProps {
    readonly data: TripDeskData
    readonly at: "home" | "reservations" | "messages"
    readonly on: DeskSkinProps["on"]
}

/** The five places of the bottom bar of Trip eBooking; the two the simulator does not play stand greyed. */
export const TripDeskBar = (props: TripDeskBarProps): ReactElement => {
    const { words, openChats } = props.data
    const list = (kind: string): void => {
        props.on.go("list")
        props.on.openKind(kind)
    }
    const places = [
        { id: "home", glyph: "home", open: () => props.on.go("home"), count: 0 },
        { id: "reservations", glyph: "bookings", open: () => list("all"), count: 0 },
        { id: "calendar", glyph: "calendar", open: null, count: 0 },
        { id: "messages", glyph: "chat", open: () => list("messages"), count: openChats },
        { id: "more", glyph: "more", open: null, count: 0 },
    ] as const
    return (
        <Fragment reason="external: Trip eBooking">
            <nav className="site-trip-desk__bar">
                {places.map((place) =>
                    place.open === null ? (
                        <div key={place.id} className="site-trip-desk__tab">
                            <HotelUnplayed
                                icon={<HotelGlyph name={place.glyph} />}
                                label={words[place.id] ?? ""}
                                notice={words.notPlayed ?? ""}
                            />
                        </div>
                    ) : (
                        <HotelBarTab
                            key={place.id}
                            app="trip"
                            glyph={place.glyph}
                            label={words[place.id]}
                            count={place.count}
                            isCurrent={place.id === props.at}
                            open={place.open}
                        />
                    ),
                )}
            </nav>
        </Fragment>
    )
}
