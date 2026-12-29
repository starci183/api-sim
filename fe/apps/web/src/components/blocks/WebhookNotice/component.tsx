import { Alert } from "@starci/grammar/common"
import type { ReactElement } from "react"

/** What the notice says. */
export interface WebhookNoticeView {
    readonly isShown: boolean
    readonly title: string
    readonly description: string
    readonly actionLabel: string
    readonly href: string
}

/** Props for {@link WebhookNoticeBase}. */
export type WebhookNoticeBaseProps = {
    readonly props: WebhookNoticeView
}

const WebhookNoticeView = ({ props }: WebhookNoticeBaseProps): ReactElement | null =>
    props.isShown ? (
        <Alert
            tone="cautionary"
            title={props.title}
            description={props.description}
            action={{ label: props.actionLabel, href: props.href }}
        />
    ) : null

/** Says plainly that the vendor has nowhere to send its webhooks, and leads to the field. */
export const WebhookNoticeBase = (props: WebhookNoticeBaseProps): ReactElement | null => (
    <WebhookNoticeView {...props} />
)
