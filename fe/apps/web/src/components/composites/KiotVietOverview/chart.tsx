import { moneyOf } from "@/components/leaves/KiotVietGlyph"
import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import type { KiotVietDayBar } from "@/modules/types"
import { KV } from "./classNames"

/** The tallest bar, and the width one day takes, in points of the drawing. */
const HEIGHT = 120
const STEP = 40
const BAR = 26

/** The days of the chart. */
export type KiotVietChartProps = { readonly bars: ReadonlyArray<KiotVietDayBar> }

/** The last days' sales as bars; a day without sales shows only the axis. */
export const KiotVietChart = (props: KiotVietChartProps): ReactElement => {
    const top = Math.max(1, ...props.bars.map((bar) => bar.total))
    return (
        <Fragment reason="external: the simulated KiotViet app">
            <svg className={KV.bars} viewBox={`0 0 ${props.bars.length * STEP} ${HEIGHT}`} preserveAspectRatio="none">
                {props.bars.map((bar, index) => {
                    const height = Math.round((bar.total / top) * HEIGHT)
                    return (
                        <rect
                            key={bar.day}
                            className={KV.dayBar}
                            x={index * STEP + (STEP - BAR) / 2}
                            y={HEIGHT - height}
                            width={BAR}
                            height={height}
                            rx="3"
                        >
                            <title>{`${bar.day}: ${moneyOf(bar.total)}`}</title>
                        </rect>
                    )
                })}
            </svg>
        </Fragment>
    )
}
