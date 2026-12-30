import type { SapoPoint } from "./day"
import { SAPO_UI } from "@/components/branches/SapoScreen"
import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"

/** The revenue of each hour or day up to now. */
type SapoChartProps = { readonly points: ReadonlyArray<SapoPoint> }

const WIDTH = 342
const HEIGHT = 96

/** The first, middle and last name under the line; a week shows every day. */
const labelsOf = (points: ReadonlyArray<SapoPoint>): ReadonlyArray<string> => {
    if (points.length <= 7) return points.map((point) => point.label)
    return [0, Math.floor(points.length / 2), points.length - 1].map((index) => points[index]?.label ?? "")
}

/** The line over its axis, running from the start of the span to now. */
export const SapoChart = (props: SapoChartProps): ReactElement => {
    const { points } = props
    const top = Math.max(1, ...points.map((point) => point.value))
    const x = (index: number): number =>
        points.length === 1 ? WIDTH / 2 : 4 + (index / (points.length - 1)) * (WIDTH - 8)
    const y = (value: number): number => HEIGHT - 8 - (value / top) * (HEIGHT - 20)
    const last = points.at(-1)
    return (
        <Fragment reason="external: the simulated vendor's app">
            <svg className={SAPO_UI.chart} viewBox={`0 0 ${WIDTH} ${HEIGHT}`} aria-hidden="true">
                <path d={`M0 ${HEIGHT - 8}H${WIDTH}`} data-axis="true" />
                <polyline points={points.map((point, index) => `${x(index)},${y(point.value)}`).join(" ")} />
                {last === undefined ? null : <circle cx={x(points.length - 1)} cy={y(last.value)} r="3.5" />}
            </svg>
            <span className={SAPO_UI.labels}>
                {labelsOf(points).map((label) => (
                    <span key={label}>{label}</span>
                ))}
            </span>
        </Fragment>
    )
}
