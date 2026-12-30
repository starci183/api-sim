import { Button, Cluster, Stack, Text } from "@starci/grammar/common"
import type { ReactElement } from "react"
import type { McpHeadView } from "@/modules/types"

/** The command and the line beside it, or the line alone on a phone once the account is full. */
const McpCommand = (props: McpHeadProps): ReactElement | null => {
    if (!props.hasCommand) return props.isFull ? <Text role="caption">{props.note}</Text> : null
    const tone = props.isFull ? "default" : "muted"
    return (
        <Cluster gap="inline" align="center">
            <Button
                variant="primary"
                startGlyph="plus"
                isDisabled={props.isDisabled}
                {...(props.isFull ? { disabledReason: props.note } : {})}
                onPress={props.onMake}
            >
                {props.makeLabel}
            </Button>
            <Text role="caption" tone={tone}>
                {props.note}
            </Text>
        </Cluster>
    )
}

/** The head of the page under its title. */
type McpHeadProps = McpHeadView & { readonly onMake: () => void }

/** What the assistant can do, the command that makes a key and the line that stands beside it. */
export const McpHead = (props: McpHeadProps): ReactElement => (
    <Stack gap="row">
        <Text tone="muted">{props.lead}</Text>
        <McpCommand {...props} />
    </Stack>
)
