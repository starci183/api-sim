import { sapoMoney, SAPO_UI } from "@/modules/config"
import { sapoSay, SapoScreen } from "@/components/branches/SapoScreen"
import { SapoPartsButton, SapoPartsIconButton } from "@/components/leaves/SapoParts"
import { SapoMoneyTake } from "@/components/leaves/SapoMoneyTake"
import { SapoGlyph } from "@/components/leaves/SapoGlyph"
import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import type { DeskSkinProps } from "@/modules/types"

type SapoDialogProps = DeskSkinProps

/** Taking the money is a page of its own; cancelling and giving back are sheets over the order. */
export const SapoDialog = (props: SapoDialogProps): ReactElement => {
    const t = sapoSay(props.props.desk)
    const state = props.props.desk.state?.vendor === "sapo" ? props.props.desk.state.data : null
    const order = state?.orders.find((each) => String(each.id) === props.props.row?.id)
    const total = Number(order?.total_price ?? 0)
    if (props.props.job?.id === "payment") {
        const foot = (
            <Fragment reason="external: the simulated vendor's app">
                <div className={SAPO_UI.foot}>
                    <span className={SAPO_UI.line}>
                        {t("owed")}
                        <b>{sapoMoney(t, 0)}</b>
                    </span>
                    <SapoPartsButton
                        label={t("finish")}
                        isDisabled={props.props.isPending}
                        onPress={props.on.confirm}
                    />
                </div>
            </Fragment>
        )
        return (
            <SapoScreen
                title={t("paymentTitle")}
                left={
                    <SapoPartsIconButton
                        label={t("back")}
                        icon={<SapoGlyph name="back" size={24} />}
                        onPress={props.on.back}
                    />
                }
                foot={foot}
                body={<SapoMoneyTake say={t} total={total} given={total} />}
            />
        )
    }
    const isCancel = props.props.job?.id === "cancel"
    return (
        <Fragment reason="external: the simulated vendor's app">
            <div className={SAPO_UI.dim}>
                <dialog open className={SAPO_UI.sheet}>
                    <b>{t(isCancel ? "cancelTitle" : "refundTitle")}</b>
                    <span>{isCancel ? t("restock") : t("refundAsk", { sum: sapoMoney(t, total) })}</span>
                    {isCancel ? <span className={SAPO_UI.muted}>{t("once")}</span> : null}
                    <SapoPartsButton
                        label={t(isCancel ? "cancelTitle" : "refundGo")}
                        look="danger"
                        isDisabled={props.props.isPending}
                        onPress={props.on.confirm}
                    />
                    <SapoPartsButton label={t("no")} look="outline" onPress={props.on.back} />
                </dialog>
            </div>
        </Fragment>
    )
}
