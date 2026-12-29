import { sapoMoney, sapoSay, SapoButton, SapoScreen, SAPO_UI } from "@/components/branches/SapoScreen"
import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import type { DeskSkinProps } from "@/modules/types"

type SapoDialogProps = DeskSkinProps

/** Taking the money is a page of its own; cancelling and giving back are sheets over the order. */
export const SapoDialog = (props: SapoDialogProps): ReactElement => {
    const t = sapoSay(props.props.desk)
    const state = props.props.desk.state?.vendor === "sapo" ? props.props.desk.state.data : null
    const order = state?.orders.find((each) => String(each.id) === props.props.row?.id)
    const sum = sapoMoney(t, order?.total_price ?? 0)
    if (props.props.job?.id === "payment") {
        const foot = (
            <Fragment reason="external: the simulated vendor's app">
                <div className={SAPO_UI.foot}>
                    <span className={SAPO_UI.line}>{t("left")}</span>
                    <SapoButton label={t("finish")} isDisabled={props.props.isPending} onPress={props.on.confirm} />
                </div>
            </Fragment>
        )
        return (
            <SapoScreen
                title={t("paymentTitle")}
                left={<SapoButton label={t("back")} look="outline" onPress={props.on.back} />}
                foot={foot}
                body={
                    <Fragment reason="external: the simulated vendor's app">
                        <div className={SAPO_UI.section}>
                            <span className={SAPO_UI.muted}>{t("method")}</span>
                            <span className={SAPO_UI.item}>{t("cash")}</span>
                            <span className={SAPO_UI.muted}>{t("given")}</span>
                            <b className={SAPO_UI.big}>{sum}</b>
                        </div>
                    </Fragment>
                }
            />
        )
    }
    const isCancel = props.props.job?.id === "cancel"
    const sheet = (
        <Fragment reason="external: the simulated vendor's app">
            <div className={SAPO_UI.dim}>
                <dialog open className={SAPO_UI.sheet}>
                    <b>{t(isCancel ? "cancelTitle" : "refundTitle")}</b>
                    <span>{isCancel ? t("restock") : t("refundAsk", { sum })}</span>
                    {isCancel ? <span className={SAPO_UI.muted}>{t("once")}</span> : null}
                    <SapoButton
                        label={t(isCancel ? "cancelTitle" : "refundGo")}
                        look="danger"
                        isDisabled={props.props.isPending}
                        onPress={props.on.confirm}
                    />
                    <SapoButton label={t("no")} look="outline" onPress={props.on.back} />
                </dialog>
            </div>
        </Fragment>
    )
    return (
        <SapoScreen
            title={order?.name ?? t("record")}
            over={sheet}
            body={
                <Fragment reason="external: the simulated vendor's app">
                    <div className={SAPO_UI.head}>
                        <b className={SAPO_UI.big}>{sum}</b>
                    </div>
                </Fragment>
            }
        />
    )
}
