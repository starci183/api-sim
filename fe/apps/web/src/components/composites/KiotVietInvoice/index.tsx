import { KiotVietBar } from "@/components/branches/KiotVietBar"
import { KiotVietGlyph } from "@/components/leaves/KiotVietGlyph"
import { KiotVietSheet } from "@/components/branches/KiotVietSheet"
import { filled } from "@/modules/config"
import { Fragment } from "@starci/grammar/common"
import { useState, type ReactElement } from "react"
import type { KiotVietRecordingProps } from "@/modules/types"
import { KiotVietLines } from "@/components/branches/KiotVietLines"
import { KV } from "./classNames"

/** What can be done with an invoice that the simulation does not play. */
const UNPLAYED = [
    { id: "returnGoods", icon: "undo" },
    { id: "print", icon: "print" },
    { id: "share", icon: "share" },
] as const

/** What KiotVietInvoice is given. */
type KiotVietInvoiceProps = KiotVietRecordingProps

/** One invoice. */
export const KiotVietInvoice = (props: KiotVietInvoiceProps): ReactElement => {
    const { view, data, words, onUnplayed } = props
    const [isMenu, setIsMenu] = useState(false)
    const invoice = data.invoices.find((each) => each.id === view.props.row?.id)
    if (invoice === undefined) return <KiotVietBar title="" />
    const cancel = props.jobOf("cancel")
    const facts = [
        { term: "priceBookLabel", value: filled(words, "priceBook") },
        { term: "channel", value: filled(words, "direct") },
        { term: "seller", value: invoice.seller },
        { term: "branch", value: invoice.branch },
    ]
    return (
        <Fragment reason="external: the simulated KiotViet app">
            <KiotVietBar title="" {...props.headOf(() => setIsMenu(true))} />
            <div className={KV.body}>
                <div className={KV.cardPairs}>
                    <span className={KV.rowMain}>
                        <span className={KV.name}>{invoice.code}</span>
                        <span className={KV.meta}>{invoice.time}</span>
                    </span>
                    <span className={KV.tag} data-tag={invoice.tag}>
                        {invoice.status}
                    </span>
                </div>
                <KiotVietLines document={invoice} words={words} />
                <div className={KV.card}>
                    {facts.map((fact) => (
                        <div key={fact.term} className={KV.sum}>
                            <span className={KV.meta}>{filled(words, fact.term)}</span>
                            <span>{fact.value}</span>
                        </div>
                    ))}
                </div>
            </div>
            <div className={KV.foot}>
                <div className={KV.buttons}>
                    <button type="button" className={KV.button} data-look="text" data-off="true" onClick={onUnplayed}>
                        <KiotVietGlyph name="pen" />
                        {filled(words, "update")}
                    </button>
                </div>
            </div>
            {isMenu ? (
                <KiotVietSheet
                    onClose={() => setIsMenu(false)}
                    closeLabel={filled(words, "close")}
                    items={[
                        ...UNPLAYED.map((each) => ({
                            id: each.id,
                            icon: each.icon,
                            label: filled(words, each.id),
                            isOff: true,
                            onPress: onUnplayed,
                        })),
                        {
                            id: "cancel",
                            icon: "trash",
                            label: filled(words, "cancelInvoice"),
                            isDisabled: cancel === undefined,
                            onPress: () => {
                                setIsMenu(false)
                                props.press(cancel)
                            },
                        },
                    ]}
                />
            ) : null}
        </Fragment>
    )
}
