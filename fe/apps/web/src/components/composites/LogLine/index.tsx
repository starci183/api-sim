import {
    Button,
    CodeBlock,
    DescriptionList,
    Disclosure,
    Stack,
    Text,
    type CodeBlockLabels,
} from "@starci/grammar/common"
import type { ReactElement } from "react"
import type { LogLineView } from "@/modules/types"

/** What one line of the log draws. */
type LogLineProps = {
    readonly line: LogLineView
    readonly replayLabel: string
    readonly codeLabels: Partial<CodeBlockLabels>
    readonly isReplaying: boolean
    readonly onReplay: (id: string) => void
}

/** One row of the log that opens to its headers, bodies, signed text and retries. */
export const LogLine = (props: LogLineProps): ReactElement => (
    <Disclosure
        title={props.line.title}
        {...(props.line.reason === "" ? {} : { summary: <Text tone="danger">{props.line.reason}</Text> })}
        body={
            <Stack gap="row" align="start">
                <DescriptionList items={[...props.line.facts]} />
                {props.line.replayId === "" ? null : (
                    <Button
                        variant="border"
                        isPending={props.isReplaying}
                        onPress={() => props.onReplay(props.line.replayId)}
                    >
                        {props.replayLabel}
                    </Button>
                )}
                <Stack gap="inline">
                    {props.line.blocks.map((block) => (
                        <CodeBlock
                            key={block.id}
                            title={block.title}
                            code={block.code}
                            language={block.language}
                            labels={props.codeLabels}
                            maxLines={20}
                        />
                    ))}
                </Stack>
            </Stack>
        }
    />
)
