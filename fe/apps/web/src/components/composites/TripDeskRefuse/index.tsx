import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import type { DeskSkinProps, TripDeskData } from "@/modules/types"

/** The yes or no of a rejection. */
interface TripDeskRefuseProps {
    readonly data: TripDeskData
    readonly on: DeskSkinProps["on"]
}

/** The question a rejection asks before it is made. */
export const TripDeskRefuse = (props: TripDeskRefuseProps): ReactElement => {
    const { words } = props.data
    return (
        <Fragment reason="external: Trip eBooking">
            <div className="site-trip-desk__shade">
                <div className="site-trip-desk__sheet" role="alertdialog" aria-label={words.rejectTitle}>
                    <b>{words.rejectTitle}</b>
                    <span>{words.rejectText}</span>
                    <button
                        type="button"
                        className="site-trip-desk__button"
                        data-fill="true"
                        onClick={props.on.confirm}
                    >
                        {words.reject}
                    </button>
                    <button type="button" className="site-trip-desk__button" onClick={props.on.back}>
                        {words.cancel}
                    </button>
                </div>
            </div>
        </Fragment>
    )
}
