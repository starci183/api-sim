import { Button, Form, Input, Stack, SurfaceCard, Text } from "@starci/grammar/common"
import type { ReactElement } from "react"

/** What the notice says. */
export interface WebhookNoticeView {
    readonly isShown: boolean
    /** The name of the region this stands in place of; a phone goes without it. */
    readonly region: string
    readonly title: string
    readonly description: string
    readonly label: string
    readonly placeholder: string
    readonly hint: string
    readonly error: string
    readonly save: string
    readonly address: string
    readonly isPending: boolean
}

/** What the notice reports. */
export interface WebhookNoticeActions {
    readonly type: (address: string) => void
    readonly submit: () => void
}

/** Props for {@link WebhookNoticeBase}. */
export type WebhookNoticeBaseProps = {
    readonly props: WebhookNoticeView
    readonly on: WebhookNoticeActions
}

const AddressForm = ({ props, on }: WebhookNoticeBaseProps): ReactElement => (
    <Form label={props.title} onSubmit={on.submit} validationBehavior="aria">
        <Stack gap="row">
            <Input
                id="webhook-address"
                name="webhookAddress"
                label={props.label}
                description={props.hint}
                placeholder={props.placeholder}
                autoComplete="off"
                value={props.address}
                onValueChange={on.type}
                {...(props.error === "" ? {} : { errorMessage: props.error, isInvalid: true })}
            />
            <Stack gap="inline" align="start">
                <Button variant="border" type="submit" width="fill-narrow" isPending={props.isPending}>
                    {props.save}
                </Button>
            </Stack>
        </Stack>
    </Form>
)

const Notice = ({ props, on }: WebhookNoticeBaseProps): ReactElement => (
    <Stack gap="row">
        <Stack gap="identity">
            <Text role="title.section">{props.title}</Text>
            <Text tone="muted">{props.description}</Text>
        </Stack>
        <AddressForm props={props} on={on} />
    </Stack>
)

const WebhookNoticeView = ({ props, on }: WebhookNoticeBaseProps): ReactElement | null => {
    if (!props.isShown) return null
    return (
        <SurfaceCard {...(props.region === "" ? { ariaLabel: props.title } : { label: props.region })}>
            <Notice props={props} on={on} />
        </SurfaceCard>
    )
}

/** Says plainly that the vendor has nowhere to send its webhooks, with the field that ends it. */
export const WebhookNoticeBase = (props: WebhookNoticeBaseProps): ReactElement | null => (
    <WebhookNoticeView {...props} />
)
