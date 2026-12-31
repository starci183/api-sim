import type { ReactElement } from "react"
import { Spinner, Stack } from "@starci/grammar/common"

/** The word a wait announces. */
type LoadingNoticeProps = { readonly label: string }

/** A wait shown as one announced spinner, in the middle. */
export const LoadingNotice = (props: LoadingNoticeProps): ReactElement => (
    <Stack gap="row" align="center">
        <Spinner label={props.label} />
    </Stack>
)
