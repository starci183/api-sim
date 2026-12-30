import { KiotVietBar } from "@/components/branches/KiotVietBar"
import { KiotVietSheet } from "@/components/branches/KiotVietSheet"
import { filled } from "@/modules/config"
import { Fragment } from "@starci/grammar/common"
import { useState, type ReactElement } from "react"
import type { KiotVietRecordingProps } from "@/modules/types"
import { KiotVietPair } from "@/components/leaves/KiotVietPair"
import { KV } from "./classNames"

/** What KiotVietCustomer is given. */
type KiotVietCustomerProps = KiotVietRecordingProps

/** One customer. */
export const KiotVietCustomer = (props: KiotVietCustomerProps): ReactElement => {
    const { view, data, words, onUnplayed } = props
    const customer = data.customers.find((each) => each.id === view.props.row?.id)
    const [isMenu, setIsMenu] = useState(false)
    if (customer === undefined) return <KiotVietBar title="" />
    const basics = [
        { term: "name", value: customer.name },
        { term: "phone", value: customer.phone },
        { term: "code", value: customer.code },
        { term: "branch", value: data.branch },
    ]
    const more = [
        ["address", customer.address],
        ["groups", customer.groups],
        ["email", customer.email],
        ["note", customer.note],
    ] as const
    return (
        <Fragment reason="external: the simulated KiotViet app">
            <KiotVietBar title="" {...props.headOf(() => setIsMenu(true))} />
            <div className={KV.body}>
                <div className={KV.card}>
                    <div className={KV.pairs}>
                        <span className={KV.meta}>{filled(words, "basicInfo")}</span>
                        <button type="button" className={KV.link} onClick={() => props.press(props.jobOf("edit"))}>
                            {filled(words, "edit")}
                        </button>
                    </div>
                    {basics.map((fact) => (
                        <KiotVietPair key={fact.term} term={filled(words, fact.term)} value={fact.value} />
                    ))}
                </div>
                <div className={KV.card}>
                    <button type="button" className={KV.action} onClick={() => view.on.openKind("invoices")}>
                        {filled(words, "history")}
                    </button>
                    <button type="button" className={KV.action} data-off="true" onClick={onUnplayed}>
                        {filled(words, "debt")}
                    </button>
                </div>
                <div className={KV.card}>
                    {more.map(([term, value]) => (
                        <KiotVietPair key={term} term={filled(words, term)} value={value} />
                    ))}
                    <button type="button" className={KV.action} data-off="true" onClick={onUnplayed}>
                        {filled(words, "taxInfo")}
                    </button>
                </div>
            </div>
            {isMenu ? (
                <KiotVietSheet
                    onClose={() => setIsMenu(false)}
                    closeLabel={filled(words, "close")}
                    items={[
                        {
                            id: "delete",
                            icon: "trash",
                            label: filled(words, "deleteQuestionTitle"),
                            onPress: () => {
                                setIsMenu(false)
                                props.press(props.jobOf("delete"))
                            },
                        },
                    ]}
                />
            ) : null}
        </Fragment>
    )
}
