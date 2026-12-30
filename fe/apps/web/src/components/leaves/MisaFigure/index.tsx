import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"

const DAY = 10

/** Whole dong as MISA writes them: 495.000. */
const money = (value: number): string => {
    const digits = String(Math.round(value))
    const groups: Array<string> = []
    for (let end = digits.length; end > 0; end -= 3) groups.unshift(digits.slice(Math.max(0, end - 3), end))
    return groups.join(".")
}

/** One figure of the books: whole dong, a quantity, or a day. */
interface MisaFigureProps {
    readonly value: number | string
    readonly kind?: "money" | "quantity"
}

/** 495.000, 3,00, or 30/12/2026 from an ISO day or instant. */
export const MisaFigure = (props: MisaFigureProps): ReactElement => {
    const { value, kind = "money" } = props
    let text: string
    if (typeof value === "string") {
        text = value.slice(0, DAY).split("-").toReversed().join("/")
    } else if (kind === "money") {
        text = money(value)
    } else {
        const [whole, part] = value.toFixed(2).split(".")
        text = `${money(Number(whole))},${part}`
    }
    return <Fragment reason="external: MISA AMIS">{text}</Fragment>
}
