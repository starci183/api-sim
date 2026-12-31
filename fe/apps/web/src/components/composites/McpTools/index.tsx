import { Button, Section, Stack, Text } from "@starci/grammar/common"
import type { ReactElement } from "react"
import type { McpToolsView } from "@/modules/types"

/** What the tools draw and report. */
type McpToolsProps = McpToolsView & {
    /** True while every tool is listed. */
    readonly isOpen: boolean
    readonly onToggle: () => void
}

/** What the assistant can do: in one line, and tool by tool once asked for. */
export const McpTools = (props: McpToolsProps): ReactElement => (
    <Section
        title={props.title}
        action={<Button onPress={props.onToggle}>{props.isOpen ? props.less : props.all}</Button>}
    >
        <Text role="caption" tone="muted">
            {props.summary}
        </Text>
        {props.isOpen ? (
            <Stack gap="inline">
                {props.items.map((tool) => (
                    <Stack key={tool.id} gap="identity">
                        <Text mono>{tool.id}</Text>
                        <Text role="caption" tone="muted">
                            {tool.does}
                        </Text>
                    </Stack>
                ))}
            </Stack>
        ) : null}
    </Section>
)
