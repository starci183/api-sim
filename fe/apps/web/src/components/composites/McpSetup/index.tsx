import { Button, CodeBlock, CopyField, Stack, Tabs, Text } from "@starci/grammar/common"
import { useId, type ReactElement } from "react"
import type { CodeColours, McpSetupFields, McpSetupView } from "@/modules/types"

/** What the tabs and the text draw. */
type McpSetupProps = McpSetupView & {
    /** The colours of the setup text, where it has them. */
    readonly colours: CodeColours
    readonly onPick: (client: string) => void
    readonly onCopy: () => void
    /** The header field was copied by its own action. */
    readonly onHeaderCopied?: () => void
}

type McpFieldsProps = McpSetupView &
    McpSetupFields & {
        readonly onHeaderCopied?: () => void
    }

/** The address and the header of a program without a setup text of its own. */
const McpFields = (props: McpFieldsProps): ReactElement => {
    const { words, onHeaderCopied } = props
    return (
        <>
            <CopyField
                label={words.address}
                value={props.url}
                copyLabel={words.copyAddress}
                copiedLabel={words.copied}
                copyErrorLabel={words.copyError}
            />
            <CopyField
                label={words.header}
                value={props.authorization}
                copyLabel={words.copyHeader}
                copiedLabel={words.copied}
                copyErrorLabel={words.copyError}
                {...(onHeaderCopied === undefined ? {} : { onCopy: onHeaderCopied })}
            />
        </>
    )
}

type McpTextProps = McpSetupView & {
    readonly colours: CodeColours
    readonly onCopy: () => void
    readonly onHeaderCopied?: () => void
}

/** The setup text of the picked program, with the phone's copy button under it. */
const McpText = ({ onCopy, onHeaderCopied, colours, ...view }: McpTextProps): ReactElement => {
    const { words } = view
    const tokens = colours[view.text]
    if (view.fields !== null) {
        return <McpFields {...view} {...view.fields} {...(onHeaderCopied === undefined ? {} : { onHeaderCopied })} />
    }
    return (
        <>
            <CodeBlock
                code={view.text}
                label={words.copyConfig}
                lineNumbers={false}
                {...(tokens === undefined ? {} : { tokens })}
                copyable={view.isCopyable}
                labels={{ copy: words.copy, copied: words.copied, copyError: words.copyError }}
            />
            {view.phoneCopy === "" ? null : (
                <Button width="fill" onPress={onCopy}>
                    {view.phoneCopy}
                </Button>
            )}
        </>
    )
}

/** The tabs of the AI programs and the setup text of the picked one. */
export const McpSetup = (props: McpSetupProps): ReactElement => {
    const panelId = useId()
    return (
        <Stack gap="row">
            <Text role="caption" tone="muted">
                {props.hint}
            </Text>
            <Tabs
                label={props.words.tabs}
                items={[...props.tabs]}
                selectedKey={props.client}
                onSelect={props.onPick}
                panelId={panelId}
            />
            <div id={panelId} role="tabpanel">
                <Stack gap="row">
                    <McpText {...props} onCopy={props.onCopy} />
                </Stack>
            </div>
        </Stack>
    )
}
