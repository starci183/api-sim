import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { HotelGlyph } from "@/components/leaves/HotelGlyph"
import { HotelUnplayed } from "@/components/leaves/HotelUnplayed"
import type { TripChatView as Chat, TripDeskData } from "@/modules/types"

/** One chat, and the way back. */
interface TripDeskChatProps {
    readonly data: TripDeskData
    readonly chat: Chat
    readonly back: () => void
}

/** One chat with a guest in Trip eBooking. Nobody at the hotel writes here: the partner's app answers. */
export const TripDeskChat = (props: TripDeskChatProps): ReactElement => {
    const { chat } = props
    const { words } = props.data
    return (
        <Fragment reason="external: Trip eBooking">
            <div className="trip-desk__top trip-desk__top--left">
                <button type="button" aria-label={words.back} onClick={props.back}>
                    <HotelGlyph name="back" />
                </button>
                <span className="trip-desk__name">{chat.guest}</span>
                <HotelUnplayed icon={<HotelGlyph name="bookings" />} notice={words.notPlayed ?? ""} />
            </div>
            <div className="trip-desk__section">
                <HotelUnplayed
                    icon={<HotelGlyph name="translate" />}
                    label={words.translation ?? ""}
                    notice={words.notPlayed ?? ""}
                />
                <HotelUnplayed label={words.history ?? ""} notice={words.notPlayed ?? ""} />
            </div>
            <div className="trip-desk__scroll">
                <div className="trip-desk__chat">
                    {chat.lines.map((line) => (
                        <div key={line.id} className="trip-desk__bubble" data-side={line.side}>
                            <span className="trip-desk__small">
                                {line.side === "hotel" ? words.hotelLabel : `${chat.guest} ${line.time}`}
                            </span>
                            <span className="trip-desk__said">{line.text}</span>
                        </div>
                    ))}
                </div>
            </div>
            <div className="trip-desk__composer">
                <HotelUnplayed icon={<HotelGlyph name="note" />} notice={words.notPlayed ?? ""} />
                <HotelUnplayed label={words.write ?? ""} notice={words.notPlayed ?? ""} />
                <HotelUnplayed icon={<HotelGlyph name="smile" />} notice={words.notPlayed ?? ""} />
                <HotelUnplayed icon={<HotelGlyph name="add" />} notice={words.notPlayed ?? ""} />
            </div>
        </Fragment>
    )
}
