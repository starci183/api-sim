import type { ReactElement } from "react"
import { BookingGuestSide } from "@/components/branches/BookingScreen"
import type { DeskSkinProps } from "@/modules/types"

type BookingGuestProps = DeskSkinProps

/** The page the guest's side opens on. */
export const BookingGuest = (props: BookingGuestProps): ReactElement => <BookingGuestSide {...props} />
