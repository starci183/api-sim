import { KiotVietBar, KiotVietToast, filled } from "@/components/leaves/KiotVietGlyph"
import { Fragment } from "@starci/grammar/common"
import { useState, type ReactElement } from "react"
import { KV } from "./classNames"
import { KiotVietBuyer } from "./buyer"
import { jobOf, pressJob, type KiotVietRecordingProps } from "./contracts"
import { KiotVietLines } from "./lines"

/** What KiotVietOrder is given. */
type KiotVietOrderProps = KiotVietRecordingProps

/** One order, and its handling into an invoice. */
export const KiotVietOrder = (props: KiotVietOrderProps): ReactElement => {
    const { view, data, words } = props
    const [isHandling, setIsHandling] = useState(false)
    const [isPaid, setIsPaid] = useState(false)
    const order = data.orders.find((each) => each.id === view.props.row?.id)
    if (order === undefined) return <KiotVietBar title="" />
    const complete = jobOf(view, "complete")
    const isOpen = isHandling && complete !== undefined
    const handle = (): void => {
        if (!isOpen) {
            setIsHandling(true)
            return
        }
        setIsPaid(true)
        pressJob(view, complete)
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
                <KiotVietBuyer name={order.customer} phone={order.phone} />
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
            <KiotVietToast message={isPaid && order.tag === "done" ? filled(words, "invoiceMade") : ""} tone="done" />
        </Fragment>
    )
}
