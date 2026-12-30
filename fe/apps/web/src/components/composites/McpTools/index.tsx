import { Disclosure, Stack, SurfaceCard, Text } from "@starci/grammar/common"
import type { ReactElement } from "react"
import type { McpToolsView } from "@/modules/types"

/** What the fold draws. */
type McpToolsProps = McpToolsView

/** What the assistant can do, folded. */
export const McpTools = (props: McpToolsProps): ReactElement => (
    <SurfaceCard ariaLabel={props.title}>
        <Disclosure
            title={props.title}
            headingLevel={2}
            summary={props.summary}
            body={
                <Stack gap="row">
                    {props.items.map((tool) => (
                        <Stack key={tool.id} gap="identity">
                            <Text mono>{tool.id}</Text>
                            <Text role="caption" tone="muted">
                                {tool.does}
                            </Text>
                        </Stack>
                    ))}
                </Stack>
            }
        />
    </SurfaceCard>
)
