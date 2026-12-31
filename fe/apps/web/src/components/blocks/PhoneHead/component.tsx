import { Stack, Text } from "@starci/grammar/common"
import type { ReactElement } from "react"

/** What the line over a simulated phone says. */
export interface PhoneHeadView {
    readonly title: string
    /** Whom one is on it; an empty string where nobody is played. */
    readonly who: string
}

/** Props for {@link PhoneHeadBase}. */
export type PhoneHeadBaseProps = { readonly props: PhoneHeadView }

/** Names the phone as simulated, and whom one is on it. */
export const PhoneHeadBase = (props: PhoneHeadBaseProps): ReactElement => (
    <Stack gap="identity">
        <Text role="title.section">{props.props.title}</Text>
        {props.props.who === "" ? null : (
            <Text role="caption" tone="muted">
                {props.props.who}
            </Text>
        )}
    </Stack>
)
