import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { HotelGlyph } from "@/components/leaves/HotelGlyph"
import { HotelUnplayed } from "@/components/leaves/HotelUnplayed"
import { TravelokaBar } from "@/components/leaves/TravelokaBar"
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
            <TravelokaBar
                title={words.allotment ?? ""}
                backLabel={words.back ?? ""}
                icon={<HotelGlyph name="back" />}
                back={() => on.go("home")}
            />
            <div className="site-tera-desk__scroll">
                {data.rooms.length === 0 ? (
                    <div className="site-tera-desk__card site-tera-desk__empty">
                        <HotelGlyph name="bed" size={72} />
                        {words.noAllotment}
                    </div>
                ) : null}
                {data.rooms.map((room) => (
                    <div key={room.id} className="site-tera-desk__card">
                        <b>{room.name}</b>
                        {room.nights.length === 0 ? (
                            <div className="site-tera-desk__empty">
                                <HotelGlyph name="calendar" size={56} />
                                {words.noAllotment}
                            </div>
                        ) : (
                            <div className="site-tera-desk__night site-tera-desk__marks">
                                {heads.map((head) => (
                                    <span key={head}>{head}</span>
                                ))}
                            </div>
                        )}
                        {room.nights.map((night) => (
                            <div key={night.date} className="site-tera-desk__night">
                                <span>{night.date}</span>
                                <b>{night.available}</b>
                                {[night.isClosed, night.noArrival, night.noDeparture].map((isOn, index) => (
                                    <HotelGlyph key={heads[index + 2]} name={isOn ? "checked" : "unchecked"} />
                                ))}
                            </div>
                        ))}
                    </div>
                ))}
                {data.rooms.length === 0 ? null : (
                    <div className="site-tera-desk__save">
                        <HotelUnplayed label={words.save ?? ""} notice={words.notPlayed ?? ""} />
                    </div>
                )}
            </div>
        </Fragment>
    )
}
