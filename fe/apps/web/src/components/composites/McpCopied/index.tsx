import { Button, Cluster, Heading, Icon, IconButton, Stack, SurfaceCard, Text } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { ICON_SOURCES } from "@/components/leaves/Icon"
import type { McpCopiedView } from "@/modules/types"

/** What the view after the copy draws. */
type McpCopiedProps = McpCopiedView & {
    /** False on a phone, where the two commands are pinned to the bottom edge. */
    readonly hasCommands: boolean
    readonly onCopyPrompt: () => void
    readonly onDone: () => void
    readonly onAgain: () => void
}

/** The setup text is in the clipboard: where to paste it, what to say next, and the way out. */
export const McpCopied = (props: McpCopiedProps): ReactElement => {
    return (
        <SurfaceCard ariaLabel={props.title}>
            <Stack gap="row">
                <Cluster gap="inline" align="center">
                    <Icon source={ICON_SOURCES.done} />
                    <Heading level={2}>{props.title}</Heading>
                </Cluster>
                <Text>{props.body}</Text>
                <Text role="caption" tone="muted">
                    {props.paste}
                </Text>
                <Cluster gap="inline" justify="between" align="center" wrap={false}>
                    <Text>{props.prompt}</Text>
                    {props.isPromptCopied ? (
                        <IconButton
                            variant="link"
                            glyph="success"
                            label={props.promptCopied}
                            onPress={props.onCopyPrompt}
                        />
                    ) : (
                        <IconButton
                            variant="link"
                            source={ICON_SOURCES.copy}
                            label={props.copyPrompt}
                            onPress={props.onCopyPrompt}
                        />
                    )}
                </Cluster>
                {props.hasCommands ? (
                    <Cluster gap="inline">
                        <Button variant="primary" onPress={props.onDone}>
                            {props.done}
                        </Button>
                        <Button onPress={props.onAgain}>{props.again}</Button>
                    </Cluster>
                ) : null}
            </Stack>
        </SurfaceCard>
    )
}
