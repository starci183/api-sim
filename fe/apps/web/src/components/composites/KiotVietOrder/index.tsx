import { KiotVietBar } from "@/components/branches/KiotVietBar"
import { KiotVietNotice } from "@/components/leaves/KiotVietNotice"
import { filled } from "@/modules/config"
import { Fragment } from "@starci/grammar/common"
import { useState, type ReactElement } from "react"
import type { KiotVietRecordingProps } from "@/modules/types"
import { KiotVietLines } from "@/components/branches/KiotVietLines"
import { KV } from "./classNames"

/** What KiotVietOrder is given. */
type KiotVietOrderProps = KiotVietRecordingProps

/** One order, and its handling into an invoice. */
export const KiotVietOrder = (props: KiotVietOrderProps): ReactElement => {
    const { view, data, words } = props
    const [isHandling, setIsHandling] = useState(false)
    const [isPaid, setIsPaid] = useState(false)
    const order = data.orders.find((each) => each.id === view.props.row?.id)
    if (order === undefined) return <KiotVietBar title="" />
    const complete = props.jobOf("complete")
    const isOpen = isHandling && complete !== undefined
    const handle = (): void => {
        if (!isOpen) {
            setIsHandling(true)
            return
        }
        setIsPaid(true)
        props.press(complete)
    }
    const leave = isOpen
        ? { label: filled(words, "close"), icon: "close" as const, go: () => setIsHandling(false) }
        : { label: filled(words, "back"), icon: "back" as const, go: view.on.back }
    return (
        <Fragment reason="external: the simulated KiotViet app">
            <KiotVietBar
                title={isOpen ? `${filled(words, "newOrder")} ${order.code}` : order.code}
                sub={isOpen ? "" : `${order.time} - ${order.status}`}
                leave={leave}
            />
            <div className={KV.body}>
                <KiotVietLines document={order} words={words} />
            </div>
            {complete === undefined ? null : (
                <div className={KV.foot}>
                    {isOpen ? (
                        <div className={KV.sum}>
                            <span>{filled(words, "totalGoods")}</span>
                            <strong>{order.totalText}</strong>
                        </div>
                    ) : null}
                    <div className={KV.buttons}>
                        <button type="button" className={KV.button} disabled={view.props.isPending} onClick={handle}>
                            {filled(words, isOpen ? "checkout" : "process")}
                        </button>
                    </div>
                </div>
            )}
            <KiotVietNotice message={isPaid && order.tag === "done" ? filled(words, "invoiceMade") : ""} tone="done" />
        </Fragment>
    )
}
