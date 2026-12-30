import { Fragment } from "@starci/grammar/common"
import type { ReactElement, ReactNode } from "react"
import type { BookingStateReservation, DeskSkinProps, DeskWords } from "@/modules/types"
import { BookingBack, BookingScreen } from "./chrome"

/** One reservation on a screen of its own, with the screen it is on and the words. */
export interface BookingStayParts {
    readonly view: DeskSkinProps
    readonly reservation: BookingStateReservation
    readonly say: DeskWords
}

/** A screen about one guest's stay: its bar names the guest and leads back to the list. */
interface BookingStayScreenProps {
    readonly of: BookingStayParts
    readonly right: ReactNode
    readonly body: ReactNode
    readonly tabs?: ReactNode
    readonly foot?: ReactNode
}

/** The bar of a stay over what the screen shows. */
export const BookingStayScreen = (props: BookingStayScreenProps): ReactElement => (
    <Fragment reason="external: the simulated vendor's app">
        <BookingScreen
            title={props.of.reservation.guestName}
            under={props.of.view.props.desk.organization}
            left={<BookingBack label={props.of.view.props.kind.label} onPress={props.of.view.on.back} />}
            right={props.right}
            tabs={props.tabs}
            body={props.body}
            foot={props.foot}
        />
    </Fragment>
)
