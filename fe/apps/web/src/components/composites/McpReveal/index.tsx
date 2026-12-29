import { Button, Cluster, Heading, Stack, SurfaceCard, Text } from "@starci/grammar/common"
import type { ReactElement, ReactNode } from "react"
import type { McpRevealWords } from "@/modules/types"

/** What the once-only view draws. */
type McpRevealProps = {
    readonly words: McpRevealWords
    /** The setup text with the key filled in. */
    readonly setup: ReactNode
    /** False on a phone, where the main copy is pinned to the bottom edge. */
    readonly hasCommand: boolean
    readonly onCopy: () => void
    readonly onCopyKey: () => void
    readonly onClose: () => void
}

/** The new key, filled into the setup text, the one time it can be read. */
export const McpReveal = (props: McpRevealProps): ReactElement => {
    const { words } = props
    const close = (
        <Button variant="link" onPress={props.onClose}>
            {words.close}
        </Button>
    )
    const keyOnly = (
        <Button variant={props.hasCommand ? "border" : "link"} onPress={props.onCopyKey}>
            {words.copyKey}
        </Button>
    )
    return (
        <SurfaceCard ariaLabel={words.title}>
            <Stack gap="row">
                <Heading level={2}>{words.title}</Heading>
                <Text>
                    {words.before} <strong>{words.once}</strong>
                    {words.after}
                </Text>
                {props.setup}
                {words.failed === "" ? null : (
                    <Text tone="danger" live="assertive">
                        {words.failed}
                    </Text>
                )}
                {props.hasCommand ? (
                    <Cluster gap="inline" justify="between">
                        <Cluster gap="identity">
                            <Button variant="primary" onPress={props.onCopy}>
                                {words.copyConfig}
                            </Button>
                            {keyOnly}
                        </Cluster>
                        {close}
                    </Cluster>
                ) : (
                    <Cluster gap="inline" justify="between">
                        {close}
                        {keyOnly}
                    </Cluster>
                )}
            </Stack>
        </SurfaceCard>
    )
}
