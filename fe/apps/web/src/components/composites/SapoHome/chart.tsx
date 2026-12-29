import type { SapoHourPoint } from "./day"
import { SAPO_UI } from "@/components/branches/SapoScreen"
import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"

/** The revenue of the hours of one day; with no orders the axis stands alone. */
type SapoChartProps = { readonly points: ReadonlyArray<SapoHourPoint> }

const WIDTH = 342
const HEIGHT = 96

/** The line of the day, drawn over its axis. */
export const SapoChart = (props: SapoChartProps): ReactElement => {
    const { points } = props
    const top = Math.max(1, ...points.map((point) => point.value))
    const at = points.map((point) => `${(point.hour / 23) * WIDTH},${HEIGHT - 8 - (point.value / top) * (HEIGHT - 20)}`)
    return (
        <Fragment reason="external: the simulated vendor's app">
            <svg className={SAPO_UI.chart} viewBox={`0 0 ${WIDTH} ${HEIGHT}`} aria-hidden="true">
                <path d={`M0 ${HEIGHT - 8}H${WIDTH}`} data-axis="true" />
                {at.length === 0 ? null : <polyline points={at.join(" ")} />}
                {points.map((point, index) => (
                    <circle key={point.hour} cx={at[index]?.split(",")[0]} cy={at[index]?.split(",")[1]} r="3.5" />
                ))}
            </svg>
        </Fragment>
    )
}
