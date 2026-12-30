import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { HotelGlyph } from "@/components/leaves/HotelGlyph"
import { HotelUnplayed } from "@/components/leaves/HotelUnplayed"
import type { TripDeskData } from "@/modules/types"

/** What the home page shows. */
interface TripDeskHomeProps {
    readonly data: TripDeskData
}

/** The home page of Trip eBooking: the hotel, then the figures of its bookings. */
export const TripDeskHome = (props: TripDeskHomeProps): ReactElement => {
    const { data } = props
    const { words } = data
    const figures = [
        [words.revenue, data.revenue],
        [words.roomNights, String(data.roomNights)],
        [words.dailyRate, data.dailyRate],
    ] as const
    return (
        <Fragment reason="external: Trip eBooking">
            <div className="site-trip-desk__top" />
            <h2 className="site-trip-desk__title">
                {words.home}
                <span className="site-trip-desk__dot" />
            </h2>
            <div className="site-trip-desk__scroll">
                <div className="site-trip-desk__select">
                    {data.hotel}
                    <HotelGlyph name="down" size={18} />
                </div>
                <div className="site-trip-desk__band" />
                <div className="site-trip-desk__section">
                    {words.overview}
                    <HotelUnplayed label={words.lastDays ?? ""} notice={words.notPlayed ?? ""} />
                </div>
                {figures.map(([term, figure]) => (
                    <div key={term} className="site-trip-desk__figure">
                        <span className="site-trip-desk__small">{term}</span>
                        <b>{figure}</b>
                    </div>
                ))}
                <div className="site-trip-desk__figure">
                    <HotelUnplayed
                        icon={<HotelGlyph name="search" />}
                        label={words.searchViews ?? ""}
                        notice={words.notPlayed ?? ""}
                    />
                    <HotelUnplayed
                        icon={<HotelGlyph name="profile" />}
                        label={words.pageViews ?? ""}
                        notice={words.notPlayed ?? ""}
                    />
                </div>
                <div className="site-trip-desk__figure">
                    <span className="site-trip-desk__small">{words.bookingsFigure}</span>
                    <b>{data.confirmed}</b>
                </div>
            </div>
        </Fragment>
    )
}
