import {
    haravanMoney,
    haravanSay,
    HaravanButton,
    HaravanScreen,
    HARAVAN_UI,
    haravanLogo,
} from "@/components/branches/HaravanScreen"
import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import type { DeskSkinProps } from "@/modules/types"

const TEXT: Readonly<Record<string, readonly [string, string, string]>> = {
    confirm: ["confirmTitle", "confirmAsk", "go"],
    payment: ["payTitle", "payAsk", "payTitle"],
    ship: ["ship", "shipTitle", "ship"],
    cancel: ["cancelTitle", "cancelAsk", "cancelTitle"],
    refund: ["refundTitle", "refundAsk", "refundTitle"],
}

type HaravanDialogProps = DeskSkinProps

/** The yes of a job: a small window over the order, as the admin opens it. */
export const HaravanDialog = (props: HaravanDialogProps): ReactElement => {
    const t = haravanSay(props.props.desk)
    const state = props.props.desk.state?.vendor === "haravan" ? props.props.desk.state.data : null
    const order = state?.orders.find((each) => String(each.id) === props.props.row?.id)
    const [title, ask, go] = TEXT[props.props.job?.id ?? ""] ?? ["confirmTitle", "confirmAsk", "go"]
    const words = { code: order?.name ?? "", sum: haravanMoney(t, order?.total_price ?? 0) }
    const modal = (
        <Fragment reason="external: the simulated vendor's app">
            <div className={HARAVAN_UI.dim}>
                <dialog open className={HARAVAN_UI.modal}>
                    <b>{t(title, words)}</b>
                    <span>{t(ask, words)}</span>
                    {props.props.job?.id === "ship" ? (
                        <>
                            <span className={HARAVAN_UI.muted}>{`${t("warehouse")}: ${t("place")}`}</span>
                            <span className={HARAVAN_UI.muted}>{`${t("carrier")}: ${t("pickCarrier")}`}</span>
                        </>
                    ) : null}
                    <span className={HARAVAN_UI.actions}>
                        <HaravanButton label={t("no")} onPress={props.on.back} />
                        <HaravanButton
                            label={t(go, words)}
                            look="primary"
                            isDisabled={props.props.isPending}
                            onPress={props.on.confirm}
                        />
                    </span>
                </dialog>
            </div>
        </Fragment>
    )
    return (
        <HaravanScreen
            say={t}
            shop={props.props.desk.organization}
            logo={haravanLogo(props.props.desk)}
            current="orders"
            onOpen={props.on.openKind}
            over={modal}
            body={
                <Fragment reason="external: the simulated vendor's app">
                    <div className={HARAVAN_UI.head}>
                        <h3>{order?.name ?? ""}</h3>
                    </div>
                </Fragment>
            }
        />
    )
}
