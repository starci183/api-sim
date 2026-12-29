import type { ReactElement } from "react"
import { Spinner } from "@starci/grammar/common"

/** The word a wait announces. */
type LoadingNoticeProps = { readonly label: string }

/** A wait shown as one announced spinner. */
export const LoadingNotice = (props: LoadingNoticeProps): ReactElement => <Spinner label={props.label} />
