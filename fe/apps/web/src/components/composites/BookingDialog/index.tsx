import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { BookingScreen } from "@/components/branches/BookingScreen"
import { bookingSay } from "@/modules/i18n"
import type { DeskSkinProps } from "@/modules/types"
import { BOOKING_UI } from "./classNames"

type BookingDialogProps = DeskSkinProps

/** The sheet that asks before a stay is cancelled. */
export const BookingDialog = (props: BookingDialogProps): ReactElement => {
    const say = bookingSay(props.props.desk)
    const sheet = (
        <Fragment reason="external: the simulated vendor's app">
            <div className={BOOKING_UI.over}>
                <dialog open className={BOOKING_UI.sheet}>
                    <b>{say("cancelTitle")}</b>
                    <span>{props.props.row?.title}</span>
                    <button
                        type="button"
                        className={BOOKING_UI.button}
                        data-look="danger"
                        disabled={props.props.isPending}
                        onClick={props.on.confirm}
                    >
                        {say("cancelGo")}
                    </button>
                    <button type="button" className={BOOKING_UI.button} data-look="line" onClick={props.on.back}>
                        {say("keep")}
                    </button>
                </dialog>
            </div>
        </Fragment>
    )
    return <BookingScreen title={props.props.kind.label} body={null} over={sheet} />
}
