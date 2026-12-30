import {
    sapoMoment,
    sapoMoney,
    SapoBadge,
    SapoGlyph,
    SapoIconButton,
    SAPO_UI,
    badgesOf,
} from "@/components/branches/SapoScreen"
import { Avatar, Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import type { DeskWords, SapoStateCustomer, SapoStateOrder } from "@/modules/types"

type SapoOrderHeadProps = {
    readonly order: SapoStateOrder
    /** The customer's record, which holds the phone. */
    readonly person: SapoStateCustomer | undefined
    readonly t: DeskWords
    readonly onSoon: () => void
}

/** The grey head of an order and the line of who bought. */
export const SapoOrderHead = (props: SapoOrderHeadProps): ReactElement => {
    const { order, person, t, onSoon } = props
    const phone = person?.phone ?? ""
    const name = order.customer === null ? t("walkIn") : `${order.customer.last_name} ${order.customer.first_name}`
    return (
        <Fragment reason="external: the simulated vendor's app">
            <div className={SAPO_UI.grey}>
                <span className={SAPO_UI.row1}>
                    <b>{order.name}</b>
                    <SapoIconButton
                        label={t("copy")}
                        icon={<SapoGlyph name="copy" size={16} />}
                        onPress={() => void navigator.clipboard.writeText(order.name)}
                    />
                </span>
                <span className={SAPO_UI.muted}>{`${sapoMoment(order.created_on)} | ${t("greeting")}`}</span>
                <span className={SAPO_UI.row2}>
                    {badgesOf(order).map((badge) => (
                        <SapoBadge key={badge.word} tone={badge.tone} label={t(badge.word)} />
                    ))}
                </span>
                <b className={SAPO_UI.big}>{sapoMoney(t, order.total_price)}</b>
            </div>
            <div className={SAPO_UI.section}>
                <span className={SAPO_UI.line}>
                    <Avatar name={name} isDecorative />
                    <span className={SAPO_UI.grow}>
                        <b>{name}</b>
                        <span className={SAPO_UI.muted}>{phone}</span>
                    </span>
                    <SapoIconButton
                        label={t("message")}
                        icon={<SapoGlyph name="message" size={20} />}
                        isDimmed
                        onPress={onSoon}
                    />
                    <SapoIconButton
                        label={t("call")}
                        icon={<SapoGlyph name="call" size={20} />}
                        isDimmed
                        onPress={onSoon}
                    />
                </span>
            </div>
        </Fragment>
    )
}
