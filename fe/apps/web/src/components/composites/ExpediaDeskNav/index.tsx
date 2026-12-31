import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { HotelGlyph } from "@/components/leaves/HotelGlyph"
import { HotelUnplayed } from "@/components/leaves/HotelUnplayed"
import type { DeskSkinProps, ExpediaDeskData } from "@/modules/types"

/** The place that is open. */
interface ExpediaDeskNavProps {
    readonly data: ExpediaDeskData
    readonly at: "home" | "reservations" | "messages" | "reviews"
    readonly on: DeskSkinProps["on"]
}

/** The bottom bar of the Expedia partner app; what the simulator does not play stands greyed. */
export const ExpediaDeskNav = (props: ExpediaDeskNavProps): ReactElement => {
    const { data, on } = props
    const { words } = data
    const list = (kind: string): void => {
        on.go("list")
        on.openKind(kind)
    }
    const places = [
        { id: "home", glyph: "home", open: () => on.go("home"), count: 0 },
        { id: "reservations", glyph: "bookings", open: () => list("reservations"), count: 0 },
        {
            id: "messages",
            glyph: "chat",
            open: () => list("messages"),
            count: data.threads.filter((thread) => thread.isWaiting).length,
        },
        { id: "reviews", glyph: "star", open: () => list("reviews"), count: 0 },
    ] as const
    return (
        <Fragment reason="external: the simulated vendor's app">
            <nav className="site-exp-desk__nav">
                {places.map((place) => (
                    <button
                        key={place.id}
                        type="button"
                        aria-current={place.id === props.at ? "page" : undefined}
                        onClick={place.open}
                    >
                        <HotelGlyph name={place.glyph} />
                        {words[place.id]}
                        {place.count === 0 ? null : <span className="site-exp-desk__badge">{place.count}</span>}
                    </button>
                ))}
                <div>
                    <HotelUnplayed
                        icon={<HotelGlyph name="more" />}
                        label={words.more ?? ""}
                        notice={words.notPlayed ?? ""}
                    />
                </div>
            </nav>
        </Fragment>
    )
}
