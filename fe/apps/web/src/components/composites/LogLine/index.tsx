import {
    Accordion,
    Button,
    CodeBlock,
    DescriptionList,
    Heading,
    Section,
    Stack,
    Text,
    type CodeBlockLabels,
} from "@starci/grammar/common"
import type { ReactElement } from "react"
import type { LogDetailView, LogFold } from "@/modules/types"

/** What one open line of the log draws. */
type LogLineProps = {
    readonly detail: LogDetailView
    /** Names the figures. */
    readonly factsLabel: string
    /** Names the group of folds. */
    readonly foldsLabel: string
    readonly replayLabel: string
    readonly codeLabels: Partial<CodeBlockLabels>
    readonly isReplaying: boolean
    /** Set where the button stands in the body; a phone keeps it at the foot of the screen instead. */
    readonly onReplay?: (id: string) => void
}

/** What one fold opens to. */
const blocksOf = (fold: LogFold, codeLabels: Partial<CodeBlockLabels>): ReactElement => (
    <Stack gap="inline">
        {fold.blocks.map((block) => (
            <CodeBlock
                key={block.id}
                title={block.title}
                code={block.code}
                language={block.language}
                labels={codeLabels}
                maxLines={20}
                lineNumbers={false}
            />
        ))}
    </Stack>
)

/** One open line of the log: the verdict first, then the button, the figures and the raw text folded. */
export const LogLine = (props: LogLineProps): ReactElement => (
    <Stack gap="section">
        <Stack gap="row" align="start">
            <Heading level={2} scale="title">
                {props.detail.verdict}
            </Heading>
            {props.detail.tries === "" ? null : <Text tone="muted">{props.detail.tries}</Text>}
            {props.onReplay === undefined || props.detail.replayId === "" ? null : (
                <Button
                    variant={props.detail.isReplayMain ? "primary" : "border"}
                    isPending={props.isReplaying}
                    onPress={() => props.onReplay?.(props.detail.replayId)}
                >
                    {props.replayLabel}
                </Button>
            )}
        </Stack>
        <Section ariaLabel={props.factsLabel}>
            <DescriptionList items={[...props.detail.facts]} isDivided={false} />
        </Section>
        <Accordion
            label={props.foldsLabel}
            headingLevel={3}
            allowsMultipleExpanded
            defaultExpandedIds={[...props.detail.openFolds]}
            items={props.detail.folds.map((fold) => ({
                id: fold.id,
                title: fold.title,
                summary: fold.summary,
                content: blocksOf(fold, props.codeLabels),
            }))}
        />
    </Stack>
)
