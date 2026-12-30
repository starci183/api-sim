import { sapoMoney, SapoButton, SapoMoneyTake, SapoScreen, SAPO_UI } from "@/components/branches/SapoScreen"
import { Fragment } from "@starci/grammar/common"
import type { ReactElement, ReactNode } from "react"
import type { DeskWords } from "@/modules/types"

type SapoPosPayProps = {
    readonly t: DeskWords
    readonly back: ReactNode
    readonly total: number
    /** What the customer hands over. */
    readonly given: number
    readonly isPending: boolean
    readonly onGive: (given: number) => void
    readonly onFinish: () => void
}

/** The second step of the counter: what is handed over, and what goes back. */
export const SapoPosPay = (props: SapoPosPayProps): ReactElement => (
    <SapoScreen
        title={props.t("paymentTitle")}
        left={props.back}
        foot={
            <Fragment reason="external: the simulated vendor's app">
                <div className={SAPO_UI.foot}>
                    <span className={SAPO_UI.line}>
                        {props.t(props.given > props.total ? "change" : "owed")}
                        <b>{sapoMoney(props.t, props.given - props.total)}</b>
                    </span>
                    <SapoButton label={props.t("finish")} isDisabled={props.isPending} onPress={props.onFinish} />
                </div>
            </Fragment>
        }
        body={<SapoMoneyTake say={props.t} total={props.total} given={props.given} onGive={props.onGive} />}
    />
)
