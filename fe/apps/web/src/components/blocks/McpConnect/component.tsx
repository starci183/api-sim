import {
    Alert,
    AlertDialog,
    Button,
    Cluster,
    EmptyNotice,
    Pane,
    PaneGrid,
    PaneSection,
    PinnedActionBar,
    Section,
    Stack,
    Text,
    type ActOutcome,
} from "@starci/grammar/common"
import type { ReactElement } from "react"
import { McpCopied } from "@/components/composites/McpCopied"
import { McpHead } from "@/components/composites/McpHead"
import { McpKeys } from "@/components/composites/McpKeys"
import { McpMakeDialog } from "@/components/composites/McpMakeDialog"
import { McpPrompts } from "@/components/composites/McpPrompts"
import { McpReveal } from "@/components/composites/McpReveal"
import { McpRevokeQuestion } from "@/components/composites/McpRevokeQuestion"
import { McpSetup } from "@/components/composites/McpSetup"
import { McpTools } from "@/components/composites/McpTools"
import { SlotView } from "@/components/composites/SlotView"
import { ICON_SOURCES } from "@/components/leaves/Icon"
import type {
    CodeColours,
    McpCopiedView,
    McpDialogView,
    McpFirstRunView,
    McpHeadView,
    McpKeyRow,
    McpKeysView,
    McpLeaveView,
    McpPromptsView,
    McpRevealWords,
    McpRevokeView,
    McpSetupView,
    McpToolsView,
} from "@/modules/types"

/** The arrangements of the page: keys held, the account full, no key yet, a key just made, its text copied. */
export const MCP_CONNECT_SHAPES = ["keys", "limit", "first-run", "reveal", "copied"] as const

/** One arrangement of the page. */
export type McpConnectShape = (typeof MCP_CONNECT_SHAPES)[number]

/** What the block draws. */
export interface McpConnectView {
    readonly head: McpHeadView
    readonly setup: McpSetupView
    readonly keys: McpKeysView
    readonly prompts: McpPromptsView
    readonly tools: McpToolsView
    readonly firstRun: McpFirstRunView
    readonly reveal: McpRevealWords
    readonly copied: McpCopiedView
    readonly dialog: McpDialogView
    readonly revoke: McpRevokeView
    readonly leave: McpLeaveView
    readonly isPhone: boolean
    /** True while every tool is listed. */
    readonly isEveryTool: boolean
    /** The colours of the setup text. */
    readonly colours: CodeColours
}

/** What the block reports. */
export interface McpConnectActions {
    readonly pickClient: (client: string) => void
    readonly openMake: () => void
    readonly shutMake: () => void
    readonly changeName: (name: string) => void
    readonly submitName: () => void
    readonly askRevoke: (id: string) => void
    readonly revoke: () => Promise<ActOutcome>
    readonly keep: () => void
    readonly retry: () => void
    readonly toggleTools: () => void
    readonly copyPrompt: (id: string) => void
    readonly copySetup: () => void
    readonly copyKey: () => void
    readonly headerCopied: () => void
    readonly close: () => void
    readonly keepOpen: () => void
    readonly forget: () => Promise<ActOutcome>
    readonly done: () => void
}

/** Props for {@link McpConnectBase}. */
export type McpConnectBaseProps = {
    readonly shape: McpConnectShape
    readonly props: McpConnectView
    readonly on: McpConnectActions
}

type PartProps = Omit<McpConnectBaseProps, "shape">

type HeldProps = PartProps & {
    /** True when the account is full: the keys then come first. */
    readonly isFull: boolean
}

/** The rows drawn as bones before the first answer. */
const BONES: ReadonlyArray<McpKeyRow> = ["one", "two"].map((id) => ({ id, name: id, lastUsedAt: null, expires: id }))

const Setup = ({ props, on }: PartProps): ReactElement => (
    <Section title={props.setup.words.title}>
        <McpSetup {...props.setup} colours={props.colours} onPick={on.pickClient} onCopy={on.copySetup} />
    </Section>
)

const Keys = ({ props, on }: PartProps): ReactElement => (
    <Section title={props.keys.words.title} {...(props.keys.count === undefined ? {} : { count: props.keys.count })}>
        <SlotView
            slot={props.keys.slot}
            placeholder={BONES}
            labels={props.keys.labels}
            failedCard={{ description: props.keys.failedDescription }}
            onRetry={on.retry}
            render={(rows, isLoading) => (
                <McpKeys
                    words={props.keys.words}
                    locale={props.keys.locale}
                    rows={rows}
                    isLoading={isLoading}
                    onRevoke={on.askRevoke}
                />
            )}
        />
    </Section>
)

const MakeDialog = ({ props, on }: PartProps): ReactElement => (
    <McpMakeDialog {...props.dialog} onShut={on.shutMake} onChange={on.changeName} onSubmit={on.submitName} />
)

/** The side stands beside the keys where there is room, and under them where there is not. */
const PANES = {
    areas: { base: ["main", "side"], wide: ["main side"] },
    columns: { base: ["fill"], wide: ["fill", "standard"] },
    rows: { base: ["auto", "auto"], wide: ["fill"] },
} as const

/** The setup and the keys, and beside them what to say, what the assistant can do and what to know. */
const Held = ({ props, on, isFull }: HeldProps): ReactElement => {
    const keys = <Keys props={props} on={on} />
    const setup = <Setup props={props} on={on} />
    return (
        <>
            <PaneGrid label={props.head.title} {...PANES}>
                <Pane area="main" content="full" scroll label={props.head.title}>
                    <PaneSection align="center">
                        <McpHead {...props.head} onMake={on.openMake} />
                    </PaneSection>
                    <PaneSection gap="section">
                        {props.head.full === "" ? null : <Alert tone="cautionary" title={props.head.full} />}
                        {isFull ? keys : setup}
                        {isFull ? setup : keys}
                    </PaneSection>
                </Pane>
                <Pane area="side" content="full" scroll label={props.prompts.title}>
                    <PaneSection gap="section">
                        <McpPrompts {...props.prompts} onCopy={on.copyPrompt} />
                        <McpTools {...props.tools} isOpen={props.isEveryTool} onToggle={on.toggleTools} />
                        <Section title={props.head.sharedTitle}>
                            <Text role="caption" tone="muted">
                                {props.head.shared}
                            </Text>
                        </Section>
                    </PaneSection>
                </Pane>
            </PaneGrid>
            <MakeDialog props={props} on={on} />
            <McpRevokeQuestion {...props.revoke} onKeep={on.keep} onRevoke={on.revoke} />
        </>
    )
}

/** The greeting of an account without a key. */
const FirstRun = ({ props, on }: PartProps): ReactElement => (
    <>
        <EmptyNotice
            media={{ icon: ICON_SOURCES.key }}
            message={props.firstRun.title}
            description={props.firstRun.description}
            steps={[...props.firstRun.steps]}
            actionLabel={props.head.makeLabel}
            onAction={on.openMake}
        />
        <Cluster gap="inline" justify="center">
            <Text role="caption" tone="muted">
                {props.head.shared}
            </Text>
        </Cluster>
        <MakeDialog props={props} on={on} />
    </>
)

const Reveal = ({ props, on }: PartProps): ReactElement => (
    <Stack gap="section">
        <McpReveal
            words={props.reveal}
            hasCommand={!props.isPhone}
            setup={
                <McpSetup
                    {...props.setup}
                    colours={props.colours}
                    onPick={on.pickClient}
                    onCopy={on.copySetup}
                    onHeaderCopied={on.headerCopied}
                />
            }
            onCopy={on.copySetup}
            onCopyKey={on.copyKey}
            onClose={on.close}
        />
        {props.isPhone ? (
            <PinnedActionBar label={props.reveal.copyConfig}>
                <Button variant="primary" width="fill" onPress={on.copySetup}>
                    {props.reveal.copyConfig}
                </Button>
            </PinnedActionBar>
        ) : null}
        <AlertDialog
            title={props.leave.title}
            description={props.leave.description}
            tone="negative"
            cancelLabel={props.leave.stay}
            confirmLabel={props.leave.confirm}
            isOpen={props.leave.isOpen}
            onOpenChange={(isOpen) => (isOpen ? undefined : on.keepOpen())}
            onConfirm={on.forget}
        />
    </Stack>
)

const Copied = ({ props, on }: PartProps): ReactElement => (
    <Stack gap="section">
        <McpCopied
            {...props.copied}
            hasCommands={!props.isPhone}
            onCopyPrompt={() => on.copyPrompt("first")}
            onDone={on.done}
            onAgain={on.copySetup}
        />
        {props.isPhone ? (
            <PinnedActionBar label={props.copied.done}>
                <Stack gap="inline">
                    <Button width="fill" onPress={on.copySetup}>
                        {props.copied.again}
                    </Button>
                    <Button variant="primary" width="fill" onPress={on.done}>
                        {props.copied.done}
                    </Button>
                </Stack>
            </PinnedActionBar>
        ) : null}
    </Stack>
)

/** Little content: the pane keeps its full size and what is in it stands narrow in the middle. */
const inMiddle = (label: string, part: ReactElement, head: ReactElement | null = null): ReactElement => (
    <PaneGrid label={label} areas={["main"]}>
        <Pane area="main" content="full" label={label}>
            {head === null ? null : <PaneSection align="center">{head}</PaneSection>}
            <PaneSection gap="section" scroll={{ label, align: "center" }}>
                <Cluster gap="row" justify="center">
                    <Stack gap="inline" measure="reading">
                        {part}
                    </Stack>
                </Cluster>
            </PaneSection>
        </Pane>
    </PaneGrid>
)

/** An account with keys reads two panes; a first visit, a new key and its copy stand alone in the middle. */
const McpConnectView = ({ shape, props, on }: McpConnectBaseProps): ReactElement => {
    switch (shape) {
        case "keys":
            return <Held props={props} on={on} isFull={false} />
        case "limit":
            return <Held props={props} on={on} isFull />
        case "first-run":
            return inMiddle(props.head.title, <FirstRun props={props} on={on} />, <McpHead {...props.head} />)
        case "reveal":
            return inMiddle(props.reveal.title, <Reveal props={props} on={on} />)
        case "copied":
            return inMiddle(props.copied.title, <Copied props={props} on={on} />)
    }
}

/** The page "Connect AI": the keys of the assistant and how to set it up. */
export const McpConnectBase = (props: McpConnectBaseProps): ReactElement => <McpConnectView {...props} />
