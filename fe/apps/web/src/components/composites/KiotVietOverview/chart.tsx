import { moneyOf } from "@/components/leaves/KiotVietGlyph"
import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import type { KiotVietDayBar } from "@/modules/types"
import { KV } from "./classNames"

/** The tallest bar, the width one day takes, and the room over and under the bars, in points of the drawing. */
const HEIGHT = 110
const STEP = 46
const BAR = 26
const ABOVE = 18
const BELOW = 18

/** The days of the chart. */
export type KiotVietChartProps = { readonly bars: ReadonlyArray<KiotVietDayBar> }

/** The last days' sales as bars, each day named under the axis and its sum over its bar. */
export const KiotVietChart = (props: KiotVietChartProps): ReactElement => {
    const top = Math.max(1, ...props.bars.map((bar) => bar.total))
    const width = props.bars.length * STEP
    const axis = ABOVE + HEIGHT
    return (
        <Fragment reason="external: the simulated KiotViet app">
            <svg className={KV.bars} viewBox={`0 0 ${width} ${axis + BELOW}`}>
                <line className={KV.axis} x1="0" y1={axis} x2={width} y2={axis} />
                {props.bars.map((bar, index) => {
                    const height = Math.round((bar.total / top) * HEIGHT)
                    const middle = index * STEP + STEP / 2
                    return (
                        <g key={bar.day}>
                            <rect
                                className={KV.dayBar}
                                x={middle - BAR / 2}
                                y={axis - height}
                                width={BAR}
                                height={height}
                                rx="3"
                            />
                            {bar.total === 0 ? null : (
                                <text className={KV.daySum} x={middle} y={axis - height - 5}>
                                    {moneyOf(bar.total)}
                                </text>
                            )}
                            <text className={KV.dayName} x={middle} y={axis + 13}>
                                {bar.day.slice(0, 5)}
                            </text>
                        </g>
                    )
                })}
            </svg>
        </Fragment>
    )
}
