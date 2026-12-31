import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { HotelGlyph } from "@/components/leaves/HotelGlyph"
import type { HotelGlyphName } from "@/modules/config"
import { HOTEL_BAR_TAB } from "./classNames"

/** One place of the bar: its glyph, its word, what waits there, and whether it is the open one. */
interface HotelBarTabProps {
    readonly app: keyof typeof HOTEL_BAR_TAB
    readonly glyph: HotelGlyphName
    readonly label: string | undefined
    readonly count: number
    readonly isCurrent: boolean
    readonly open: () => void
}

/** A place of the bottom bar of a hotel app that the simulator plays. */
export const HotelBarTab = (props: HotelBarTabProps): ReactElement => (
    <Fragment reason="external: the simulated vendor's app">
        <button
            type="button"
            className={HOTEL_BAR_TAB[props.app].tab}
            aria-current={props.isCurrent ? "page" : undefined}
            onClick={props.open}
        >
            <HotelGlyph name={props.glyph} />
            {props.label}
            {props.count === 0 ? null : <span className={HOTEL_BAR_TAB[props.app].badge}>{props.count}</span>}
        </button>
    </Fragment>
)
