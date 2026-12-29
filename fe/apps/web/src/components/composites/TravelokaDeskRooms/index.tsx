import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { HotelGlyph } from "@/components/leaves/HotelGlyph"
import { HotelUnplayed } from "@/components/leaves/HotelUnplayed"
import type { DeskSkinProps, TravelokaDeskData } from "@/modules/types"

/** The stock of the hotel's rooms. */
interface TravelokaDeskRoomsProps {
    readonly data: TravelokaDeskData
    readonly on: DeskSkinProps["on"]
}

/** The room allotment of TERA, night by night, as the partner system pushed it. */
export const TravelokaDeskRooms = (props: TravelokaDeskRoomsProps): ReactElement => {
    const { data, on } = props
    const { words } = data
    const heads = [words.day, words.available, words.notForSale, words.noCheckInShort, words.noCheckOutShort]
    return (
        <Fragment reason="external: TERA">
            <header className="tera-desk__bar">
                <button type="button" aria-label={words.back} onClick={() => on.go("home")}>
                    <HotelGlyph name="back" />
                </button>
                {words.allotment}
            </header>
            <div className="tera-desk__scroll">
                {data.rooms.map((room) => (
                    <div key={room.id} className="tera-desk__card">
                        <b>{room.name}</b>
                        {room.nights.length === 0 ? (
                            <div className="tera-desk__empty">
                                <HotelGlyph name="calendar" size={56} />
                                {words.noAllotment}
                            </div>
                        ) : (
                            <div className="tera-desk__night tera-desk__marks">
                                {heads.map((head) => (
                                    <span key={head}>{head}</span>
                                ))}
                            </div>
                        )}
                        {room.nights.map((night) => (
                            <div key={night.date} className="tera-desk__night">
                                <span>{night.date}</span>
                                <b>{night.available}</b>
                                {[night.isClosed, night.noArrival, night.noDeparture].map((isOn, index) => (
                                    <HotelGlyph key={heads[index + 2]} name={isOn ? "checked" : "unchecked"} />
                                ))}
                            </div>
                        ))}
                    </div>
                ))}
                <div className="tera-desk__card">
                    <HotelUnplayed label={words.save ?? ""} notice={words.notPlayed ?? ""} />
                </div>
            </div>
        </Fragment>
    )
}
