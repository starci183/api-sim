import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { HotelGlyph } from "@/components/leaves/HotelGlyph"
import type { DeskSkinProps, TripDeskData } from "@/modules/types"

/** The form that is open and where it goes. */
interface TripDeskSheetProps {
    readonly data: TripDeskData
    readonly view: DeskSkinProps["props"]
    readonly on: DeskSkinProps["on"]
}

/** The sheet that asks for the hotel's confirmation number. */
export const TripDeskSheet = (props: TripDeskSheetProps): ReactElement => {
    const { view, on } = props
    const { words } = props.data
    const field = view.form?.rows.flat().find((each) => each.name === "confirmationNo")
    const send = async (): Promise<void> => {
        if (await on.submit()) on.back()
    }
    return (
        <Fragment reason="external: Trip eBooking">
            <div className="site-trip-desk__shade">
                <form
                    className="site-trip-desk__sheet"
                    onSubmit={(event) => {
                        event.preventDefault()
                        void send()
                    }}
                >
                    <span className="site-trip-desk__line">
                        <span className="site-trip-desk__name">{words.confirmationNo}</span>
                        <button type="button" aria-label={words.cancel} onClick={on.back}>
                            <HotelGlyph name="close" />
                        </button>
                    </span>
                    <input
                        className="site-trip-desk__field"
                        aria-label={words.confirmationNo}
                        value={String(field?.value ?? "")}
                        autoComplete="off"
                        onChange={(event) => on.change("confirmationNo", event.target.value)}
                    />
                    {field === undefined || field.error === "" ? null : (
                        <span className="site-trip-desk__small">{field.error}</span>
                    )}
                    <button type="submit" className="site-trip-desk__button" data-fill="true" disabled={view.isPending}>
                        {words.submit}
                    </button>
                </form>
            </div>
        </Fragment>
    )
}
