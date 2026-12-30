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
    /** Opens the booking the chat is about. */
    readonly open: () => void
}

/** One chat with a guest in Trip eBooking. Nobody at the hotel writes here: the partner's app answers. */
export const TripDeskChat = (props: TripDeskChatProps): ReactElement => {
    const { chat } = props
    const { words } = props.data
    return (
        <Fragment reason="external: Trip eBooking">
            <div className="site-trip-desk__chat-head">
                <button type="button" aria-label={words.back} onClick={props.back}>
                    <HotelGlyph name="back" />
                </button>
                <div>
                    <span className="site-trip-desk__name">{chat.guest}</span>
                    <HotelUnplayed
                        icon={<HotelGlyph name="translate" size={14} />}
                        label={words.translation ?? ""}
                        notice={words.notPlayed ?? ""}
                    />
                </div>
                {chat.reservationId === "" ? null : (
                    <button type="button" className="site-trip-desk__reservation" onClick={props.open}>
                        {words.reservation}
                    </button>
                )}
            </div>
            <div className="site-trip-desk__scroll">
                <div className="site-trip-desk__history">
                    <HotelUnplayed label={words.history ?? ""} notice={words.notPlayed ?? ""} />
                    <span>{chat.day}</span>
                </div>
                <div className="site-trip-desk__chat">
                    {chat.lines.map((line) => (
                        <div key={line.id} className="site-trip-desk__bubble" data-side={line.side}>
                            {line.side === "guest" ? <HotelGlyph name="avatar" size={30} /> : null}
                            <span className="site-trip-desk__small">
                                {line.side === "hotel" ? props.data.hotel : `${chat.guest} ${line.time}`}
                            </span>
                            <span className="site-trip-desk__said">{line.text}</span>
                        </div>
                    ))}
                </div>
            </div>
            <div className="site-trip-desk__composer">
                <HotelUnplayed icon={<HotelGlyph name="note" />} notice={words.notPlayed ?? ""} />
                <HotelUnplayed label={words.write ?? ""} notice={words.notPlayed ?? ""} />
                <HotelUnplayed icon={<HotelGlyph name="smile" />} notice={words.notPlayed ?? ""} />
                <HotelUnplayed icon={<HotelGlyph name="add" />} notice={words.notPlayed ?? ""} />
            </div>
        </Fragment>
    )
}
