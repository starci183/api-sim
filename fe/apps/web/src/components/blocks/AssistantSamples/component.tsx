import { CopyField, Grid, Link, Stack, Text } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { McpPrompts } from "@/components/composites/McpPrompts"
import type { McpPromptsView } from "@/modules/types"

/** The words of the part, its sentences and the address to connect to. */
export interface AssistantSamplesView {
    readonly sentences: McpPromptsView
    readonly how: string
    readonly addressLabel: string
    readonly address: string
    readonly copyAddressLabel: string
    readonly copyErrorLabel: string
    readonly needs: string
    readonly connectLabel: string
    readonly connectHref: string
}

/** What the part reports. */
export interface AssistantSamplesActions {
    readonly copy: (id: string) => void
}

/** Props for {@link AssistantSamplesBase}. */
export type AssistantSamplesBaseProps = {
    readonly props: AssistantSamplesView
    readonly on: AssistantSamplesActions
}

const AssistantSamplesFace = ({ props, on }: AssistantSamplesBaseProps): ReactElement => (
    <Grid
        kind="pair"
        relation="equal"
        leading={<McpPrompts {...props.sentences} onCopy={on.copy} />}
        trailing={
            <Stack gap="row">
                <Text>{props.how}</Text>
                <CopyField
                    label={props.addressLabel}
                    isLabelHidden
                    value={props.address}
                    copyLabel={props.copyAddressLabel}
                    copiedLabel={props.sentences.copiedLabel}
                    copyErrorLabel={props.copyErrorLabel}
                />
                <Text role="caption" tone="muted">
                    {props.needs}
                </Text>
                <Link href={props.connectHref}>{props.connectLabel}</Link>
            </Stack>
        }
    />
)

/** Draws the sentences to copy beside the address an AI connects to. */
export const AssistantSamplesBase = (props: AssistantSamplesBaseProps): ReactElement => (
    <AssistantSamplesFace {...props} />
)
