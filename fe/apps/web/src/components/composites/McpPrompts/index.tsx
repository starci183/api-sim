import { IconButton, Section } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { ICON_SOURCES } from "@/components/leaves/Icon"
import type { McpPromptsView } from "@/modules/types"

/** What the sample sentences draw. */
type McpPromptsProps = McpPromptsView & { readonly onCopy: (id: string) => void }

/** Sentences to try, each copied by one press. The button swaps its glyph and name, so nothing moves. */
export const McpPrompts = (props: McpPromptsProps): ReactElement => (
    <Section
        kind="list"
        layout="suggestions"
        title={props.title}
        empty={null}
        items={props.items.map((prompt) => ({
            id: prompt.id,
            title: prompt.text,
            control:
                props.copiedId === prompt.id ? (
                    <IconButton
                        variant="link"
                        glyph="success"
                        label={props.copiedLabel}
                        onPress={() => props.onCopy(prompt.id)}
                    />
                ) : (
                    <IconButton
                        variant="link"
                        source={ICON_SOURCES.copy}
                        label={props.copyLabel}
                        onPress={() => props.onCopy(prompt.id)}
                    />
                ),
        }))}
    />
)
