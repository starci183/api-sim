import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { HotelGlyph } from "@/components/leaves/HotelGlyph"
import { HotelUnplayed } from "@/components/leaves/HotelUnplayed"
import type { DeskSkinProps, TripDeskData } from "@/modules/types"

/** The chats of the hotel. */
interface TripDeskMessagesProps {
    readonly data: TripDeskData
    /** What is said where there is no chat. */
    readonly empty: string
    readonly on: DeskSkinProps["on"]
}

/** The message list of Trip eBooking. */
export const TripDeskMessages = (props: TripDeskMessagesProps): ReactElement => {
    const { data, on } = props
    const { words } = data
    return (
        <Fragment reason="external: Trip eBooking">
            <div className="site-trip-desk__top">
                <HotelUnplayed icon={<HotelGlyph name="menu" />} notice={words.notPlayed ?? ""} />
            </div>
            <h2 className="site-trip-desk__title">
                {words.messageTitle}
                <span className="site-trip-desk__dot" />
            </h2>
            <div className="site-trip-desk__strip">{words.responseTime}</div>
            <div className="site-trip-desk__band" />
            <div className="site-trip-desk__pills">
                <button type="button" aria-pressed="true">
                    {words.messagesPill}
                </button>
                <HotelUnplayed
                    icon={<HotelGlyph name="profile" />}
                    label={words.support ?? ""}
                    notice={words.notPlayed ?? ""}
                />
            </div>
            <div className="site-trip-desk__scroll">
                {data.chats.length === 0 ? (
                    <div className="site-trip-desk__empty">
                        <HotelGlyph name="chat" size={96} />
                        {props.empty}
                    </div>
                ) : null}
                {data.chats.map((chat) => (
                    <button
                        key={chat.id}
                        type="button"
                        className="site-trip-desk__preview"
                        onClick={() => on.openRow(chat.id)}
                    >
                        <span className="site-trip-desk__avatar">
                            <HotelGlyph name="avatar" size={48} />
                        </span>
                        <span>
                            <span className="site-trip-desk__name">{chat.guest}</span>
                            <em>{chat.preview}</em>
                        </span>
                        <span className="site-trip-desk__number">{chat.isClosed ? words.closed : chat.time}</span>
                    </button>
                ))}
            </div>
        </Fragment>
    )
}
