import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { BookingFoot } from "@/components/branches/BookingFoot"
import { BookingNotices } from "@/components/branches/BookingNotices"
import { BookingScreen } from "@/components/branches/BookingScreen"
import { BookingOff } from "@/components/leaves/BookingOff"
import { GlyphSvg } from "@/components/leaves/GlyphSvg"
import { BookingGlyphs } from "@/components/leaves/BookingGlyphs"
import { bookingSay } from "@/modules/i18n"
import type { DeskSkinProps } from "@/modules/types"
import { BOOKING_UI } from "./classNames"

const CHIPS = ["bookings", "cancellations", "modifications", "reviews"] as const

type BookingHomeProps = DeskSkinProps

/** What happened at the property, filtered by the chips. */
export const BookingHome = (props: BookingHomeProps): ReactElement => {
    const say = bookingSay(props.props.desk)
    const opened = (props.props.kept.opened ?? "").split(" ")
    const remember = (key: string): void => props.on.keep("opened", [...opened, key].join(" "))
    return (
        <Fragment reason="external: the simulated vendor's app">
            <BookingScreen
                title={say("home")}
                look="title"
                right={
                    <BookingOff
                        label={say("search")}
                        notice={say("notPlayed")}
                        look="icon"
                        icon={<GlyphSvg drawing={BookingGlyphs["booking/search"]} label={say("search")} />}
                    />
                }
                tabs={
                    <div className={BOOKING_UI.tabs}>
                        <span className={BOOKING_UI.tab} aria-current="page">
                            <GlyphSvg drawing={BookingGlyphs["booking/bell"]} />
                            <span>{say("notifications")}</span>
                        </span>
                        <BookingOff
                            label={say("performance")}
                            notice={say("notPlayed")}
                            look="tab"
                            icon={<GlyphSvg drawing={BookingGlyphs["booking/chart"]} />}
                        />
                    </div>
                }
                foot={<BookingFoot view={props.props} actions={props.on} current="home" />}
                body={
                    <>
                        <div className={BOOKING_UI.chips}>
                            <BookingOff label={say("filters")} notice={say("notPlayed")} look="chip" />
                            {CHIPS.map((chip) => (
                                <label key={chip} className={BOOKING_UI.chip}>
                                    <input type="checkbox" data-filter={chip} />
                                    {say(`chips.${chip}`)}
                                </label>
                            ))}
                        </div>
                        <BookingNotices view={props} say={say} opened={opened} onOpened={remember} />
                    </>
                }
            />
        </Fragment>
    )
}
